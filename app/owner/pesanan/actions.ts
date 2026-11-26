"use server";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { closeOpenPayments, isPaid } from "@/lib/payments";

export type StatusResult = { ok: boolean; error?: string };

const input = z.object({
  orderId: z.uuid(),
  status: z.enum(["diproses", "siap", "selesai", "dibatalkan"]),
  reason: z.string().trim().max(200).optional(),
});

/**
 * FR-05: owner moves an order through baru → diproses → siap → selesai, or cancels from baru/diproses.
 * The database trigger enforces the state machine and timestamps; RLS limits it to the owner's restaurant.
 */
export async function setOrderStatus(raw: z.input<typeof input>): Promise<StatusResult> {
  await requireRole("owner");
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Permintaan tidak valid." };
  const { orderId, status, reason } = parsed.data;
  const db = await createClient();
  const paid = status === "dibatalkan" && (await isPaid(orderId));
  const cancelReason = `${reason || "Dibatalkan restoran"}${paid ? " · dana dikembalikan ke pelanggan" : ""}`;
  const { data, error } = await db
    .from("orders")
    .update(status === "dibatalkan" ? { status, cancel_reason: cancelReason } : { status })
    .eq("id", orderId)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: /tidak diizinkan/.test(error.message) ? "Status pesanan tidak bisa diubah ke tahap itu." : "Gagal mengubah status." };
  if (!data) return { ok: false, error: "Pesanan tidak ditemukan." };
  if (status === "dibatalkan") await closeOpenPayments(orderId);
  return { ok: true };
}

/**
 * FR-05 (customer side): cancel own order while it is still "baru" and unpaid.
 * Enforced by the same trigger (a paid order needs the restaurant to cancel + refund).
 */
export async function cancelMyOrder(orderId: string): Promise<StatusResult> {
  const user = await requireRole("customer");
  if (!z.uuid().safeParse(orderId).success) return { ok: false, error: "Permintaan tidak valid." };
  const db = await createClient();
  // Ownership first (RLS), then close any live Midtrans bill, then cancel (DB blocks cancel while a bill is open).
  const { data: own } = await db.from("orders").select("id").eq("id", orderId).eq("customer_id", user.id).maybeSingle();
  if (!own) return { ok: false, error: "Pesanan tidak ditemukan." };
  await closeOpenPayments(orderId);
  if (await isPaid(orderId)) return { ok: false, error: "Pesanan sudah dibayar. Hubungi restoran untuk membatalkan." };
  const { data, error } = await db
    .from("orders")
    .update({ status: "dibatalkan", cancel_reason: "Dibatalkan pelanggan" })
    .eq("id", orderId)
    .eq("customer_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: "Pesanan sudah diproses restoran, tidak bisa dibatalkan." };
  if (!data) return { ok: false, error: "Pesanan tidak ditemukan." };
  return { ok: true };
}

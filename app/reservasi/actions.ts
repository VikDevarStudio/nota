"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PaymentError, closeOpenDeposits, startDepositPayment, syncPayment, type Payment } from "@/lib/payments";

type Fail = { ok: false; error: string; needLogin?: boolean };

const KNOWN = ["Restoran tutup di jam itu", "Slot penuh, pilih jam lain", "Jam sudah lewat", "Tanggal reservasi maksimal 30 hari ke depan", "Jumlah orang 1 sampai 20", "Restoran tidak ditemukan"];

const createInput = z.object({
  restaurantId: z.uuid(),
  date: z.iso.date(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  partySize: z.number().int().min(1).max(20),
  note: z.string().max(200).optional(),
});

/** FR-09: create a reservation; the database validates hours and free tables. */
export async function createReservation(raw: z.input<typeof createInput>): Promise<{ ok: true; id: string; code: string } | Fail> {
  const parsed = createInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Data reservasi belum lengkap." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Masuk dulu untuk reservasi.", needLogin: true };
  if (user.role !== "customer") return { ok: false, error: "Akun restoran tidak bisa reservasi." };
  const { restaurantId, date, time, partySize, note } = parsed.data;
  const db = await createClient();
  const { data, error } = await db.rpc("create_reservation", { p_restaurant_id: restaurantId, p_date: date, p_time: time, p_party_size: partySize, p_note: note || undefined });
  if (error || !data) return { ok: false, error: KNOWN.find((m) => error?.message.includes(m)) ?? "Reservasi gagal dibuat. Coba lagi." };
  return { ok: true, id: data.id, code: data.code };
}

async function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const h = await headers();
  return h.get("origin") ?? `http://${h.get("host") ?? "localhost:3000"}`;
}

/** Deposit → Midtrans Snap (sandbox). Client redirects to redirectUrl. */
export async function payDeposit(reservationId: string, method: "qris" | "transfer" | "ewallet"): Promise<{ ok: true; redirectUrl: string | null } | Fail> {
  try {
    const user = await requireRole("customer");
    const payment = await startDepositPayment({
      reservationId: z.uuid().parse(reservationId),
      method: z.enum(["qris", "transfer", "ewallet"]).parse(method),
      customerId: user.id,
      customerEmail: user.email,
      customerName: user.fullName,
      siteUrl: await siteUrl(),
    });
    return { ok: true, redirectUrl: payment.redirect_url };
  } catch (e) {
    if (!(e instanceof PaymentError)) console.error("payDeposit", e);
    return { ok: false, error: e instanceof PaymentError ? e.message : "Terjadi kendala. Coba lagi." };
  }
}

/** "Saya sudah bayar" for a deposit: ask Midtrans about the newest bill of this reservation (RLS checks ownership). */
export async function checkDeposit(reservationId: string): Promise<{ ok: true; status: Payment["status"] | null } | Fail> {
  if (!z.uuid().safeParse(reservationId).success) return { ok: false, error: "Permintaan tidak valid." };
  const db = await createClient();
  const { data } = await db.from("payments").select("id").eq("reservation_id", reservationId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return { ok: true, status: null };
  try {
    const synced = await syncPayment(data.id);
    return { ok: true, status: synced?.status ?? null };
  } catch {
    return { ok: false, error: "Gagal memeriksa pembayaran. Coba lagi." };
  }
}

/** Customer cancels (allowed until the deposit is paid; DB trigger enforces it). */
export async function cancelMyReservation(reservationId: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole("customer");
  if (!z.uuid().safeParse(reservationId).success) return { ok: false, error: "Permintaan tidak valid." };
  const db = await createClient();
  const { data, error } = await db.from("reservations").update({ status: "dibatalkan" }).eq("id", reservationId).eq("customer_id", user.id).select("id").maybeSingle();
  if (error) return { ok: false, error: "Deposit sudah dibayar. Hubungi restoran untuk membatalkan." };
  if (!data) return { ok: false, error: "Reservasi tidak ditemukan." };
  await closeOpenDeposits(reservationId);
  return { ok: true };
}

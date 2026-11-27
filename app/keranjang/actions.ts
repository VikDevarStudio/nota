"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PlaceOrderResult =
  | { ok: true; orderId: string; code: string; total: number }
  | { ok: false; error: string; needLogin?: boolean; needProfile?: boolean };

const input = z.object({
  restaurantId: z.uuid(),
  type: z.enum(["dine_in", "bawa_pulang"]),
  tableId: z.uuid().nullable(),
  note: z.string().max(200).optional(),
  pickupAt: z.iso.datetime({ offset: true }).nullable().optional(),
  items: z.array(z.object({ menuItemId: z.uuid(), qty: z.number().int().min(1).max(99) })).min(1, "Keranjang kosong").max(50),
});

// Messages raised by create_order() are already user-facing Indonesian.
const KNOWN = ["Restoran ini sedang tidak menerima pesanan", "Terlalu banyak pesanan dalam waktu singkat. Tunggu beberapa menit.", "Restoran sedang tutup", "Meja tidak tersedia", "Keranjang kosong", "Ada menu yang habis atau tidak dikenal", "Jam ambil sudah lewat", "Jumlah tidak valid", "Restoran tidak ditemukan"];

/** FR-08: create the order. Totals are computed by the database, never taken from the client. */
export async function placeOrder(raw: z.input<typeof input>): Promise<PlaceOrderResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Pesanan tidak valid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Masuk dulu untuk memesan.", needLogin: true };
  if (!user.username) return { ok: false, error: "Lengkapi profil dulu.", needProfile: true };

  const { restaurantId, type, tableId, note, pickupAt, items } = parsed.data;
  if (type === "dine_in" && !tableId) return { ok: false, error: "Pilih nomor meja dulu." };

  const db = await createClient();
  const { data, error } = await db.rpc("create_order", {
    p_restaurant_id: restaurantId,
    p_type: type,
    p_table_id: type === "dine_in" ? tableId : null,
    p_items: items.map((i) => ({ menu_item_id: i.menuItemId, qty: i.qty })),
    p_note: note || undefined,
    p_pickup_at: type === "bawa_pulang" && pickupAt ? pickupAt : undefined,
  });
  if (error || !data) {
    const known = KNOWN.find((m) => error?.message.includes(m));
    return { ok: false, error: known ?? "Pesanan gagal dibuat. Coba lagi." };
  }
  return { ok: true, orderId: data.id, code: data.code, total: data.total };
}

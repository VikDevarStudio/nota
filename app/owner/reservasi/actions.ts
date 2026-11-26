"use server";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { closeOpenDeposits } from "@/lib/payments";
import { createClient } from "@/lib/supabase/server";

const input = z.object({
  reservationId: z.uuid(),
  status: z.enum(["dikonfirmasi", "selesai", "dibatalkan"]),
  tableId: z.uuid().optional(),
});

/**
 * FR-09 owner side: confirm (with a fitting table), mark finished, or cancel.
 * DB trigger checks the transition and table capacity; a unique index blocks double-booking a table.
 */
export async function setReservationStatus(raw: z.input<typeof input>): Promise<{ ok: boolean; error?: string }> {
  await requireRole("owner");
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Permintaan tidak valid." };
  const { reservationId, status, tableId } = parsed.data;
  const db = await createClient();
  const { data, error } = await db
    .from("reservations")
    .update(status === "dikonfirmasi" ? { status, table_id: tableId ?? null } : { status })
    .eq("id", reservationId)
    .select("id")
    .maybeSingle();
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "Meja itu sudah dipesan di jam yang sama." };
    if (/Pilih meja/.test(error.message)) return { ok: false, error: "Pilih meja yang muat untuk jumlah tamunya." };
    return { ok: false, error: "Status reservasi tidak bisa diubah ke tahap itu." };
  }
  if (!data) return { ok: false, error: "Reservasi tidak ditemukan." };
  if (status === "dibatalkan") await closeOpenDeposits(reservationId);
  return { ok: true };
}

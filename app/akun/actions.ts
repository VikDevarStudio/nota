"use server";

import { z } from "zod";
import { getCurrentUser, recentlySignedIn, safeNext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ProfileResult = { ok: true; to?: string } | { ok: false; error: string; reauth?: true };

const schema = z.object({
  fullName: z.string().trim().min(2, "Nama minimal 2 huruf").max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,20}$/, "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?62|0)8\d{7,12}$/, "Nomor HP belum benar, contoh 08123456789")
    .optional()
    .or(z.literal("")),
});

/** Name + username are what a restaurant sees on your order; phone is optional (for the restaurant to reach you). */
export async function saveProfile(raw: z.input<typeof schema> & { next?: string; consent?: boolean }): Promise<ProfileResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Masuk dulu." };
  const p = schema.safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Data belum lengkap" };
  // Accounts made via Google / email code haven't accepted yet (the sign-up form records it up front).
  const firstTime = !user.termsAccepted;
  if (firstTime && raw.consent !== true) return { ok: false, error: "Centang persetujuan Syarat, Privasi, dan usia dulu." };
  const db = await createClient();
  const { error } = await db
    .from("profiles")
    .update({ full_name: p.data.fullName, username: p.data.username, phone: p.data.phone || null, ...(firstTime ? { terms_accepted_at: new Date().toISOString() } : {}) })
    .eq("id", user.id);
  if (error) return { ok: false, error: /duplicate|unique/i.test(error.message) ? "Username sudah dipakai orang lain." : "Gagal menyimpan profil." };
  return { ok: true, to: safeNext(raw.next) ?? undefined };
}

/**
 * Deletes the signed-in account (privacy / Play Store requirement). Past orders stay for the restaurant,
 * anonymised (customer_id set null). Blocked while something is still in progress, and for restaurant owners.
 */
export async function deleteAccount(raw: { confirm: string }): Promise<ProfileResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Masuk dulu." };
  if (raw.confirm.trim().toUpperCase() !== "HAPUS") return { ok: false, error: "Ketik HAPUS untuk konfirmasi." };
  // Re-auth: a stolen or long-lived session can't delete the account on its own.
  if (!recentlySignedIn(user)) return { ok: false, reauth: true, error: "Demi keamanan, masuk ulang dulu. Setelah itu kamu punya 15 menit untuk menghapus akun." };
  const db = await createClient();
  const [own, active, booked] = await Promise.all([
    db.from("restaurants").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    db.from("orders").select("id", { count: "exact", head: true }).eq("customer_id", user.id).in("status", ["baru", "diproses", "siap"]),
    db.from("reservations").select("id", { count: "exact", head: true }).eq("customer_id", user.id).in("status", ["menunggu", "dikonfirmasi"]),
  ]);
  if (own.count) return { ok: false, error: "Akun ini memiliki restoran. Hubungi kami untuk menutup restoran dan menghapus akun." };
  if (active.count || booked.count) return { ok: false, error: "Masih ada pesanan atau reservasi yang berjalan. Selesaikan atau batalkan dulu." };
  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: "Gagal menghapus akun. Coba lagi." };
  await db.auth.signOut();
  return { ok: true, to: "/" };
}

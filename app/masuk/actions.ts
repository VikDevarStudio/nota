"use server";

import { z } from "zod";
import { safeNext } from "@/lib/auth";
import { afterSignIn } from "@/lib/after-sign-in";
import { strongPassword } from "@/lib/password";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

/**
 * Auth without email links (links open in the mail app's browser and lose the session there):
 * password, one-time email code (length set in Supabase), or Google. Supabase rate-limits sends per address and per project.
 */
export type AuthResult = { ok: true; to?: string } | { ok: false; error: string };
export type CodeType = "signup" | "email" | "recovery";

const email = z.string().trim().toLowerCase().pipe(z.email("Format email belum benar"));

function friendly(message: string) {
  if (/captcha/i.test(message)) return "Verifikasi \"Saya bukan robot\" gagal atau kedaluwarsa. Centang lagi lalu coba.";
  if (/rate limit|security purposes|too many/i.test(message)) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  if (/invalid login credentials/i.test(message)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(message)) return "Email belum diverifikasi. Masuk pakai kode untuk verifikasi.";
  if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(message)) return "Kode salah atau sudah kedaluwarsa. Minta kode baru.";
  if (/pwned|weak|compromised/i.test(message)) return "Kata sandi ini pernah bocor di internet. Pakai kata sandi lain.";
  if (/same.*password|different from the old/i.test(message)) return "Kata sandi baru harus berbeda dari yang lama.";
  return "Gagal memproses. Coba lagi sebentar.";
}

export async function loginPassword(raw: { email: string; password: string; next?: string; captchaToken?: string }): Promise<AuthResult> {
  const p = z.object({ email, password: z.string().min(1, "Isi kata sandi") }).safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Data belum lengkap" };
  const { error } = await (await createClient()).auth.signInWithPassword({ ...p.data, options: { captchaToken: raw.captchaToken } });
  if (error) return { ok: false, error: friendly(error.message) };
  return { ok: true, to: await afterSignIn(raw.next) };
}

const TAKEN = "Email ini sudah terdaftar. Silakan masuk, lanjut dengan Google, atau pakai Lupa kata sandi.";

/**
 * Sends a confirmation code. An already-registered email (incl. a Google account) is told so, like most apps:
 * Supabase returns a user with no identities instead of an error. Trade-off: reveals that the email has an account.
 */
export async function signUp(raw: { fullName: string; email: string; password: string; confirm: string; consent: boolean; captchaToken?: string }): Promise<AuthResult> {
  if (raw.consent !== true) return { ok: false, error: "Centang persetujuan usia, Syarat Layanan, dan Kebijakan Privasi dulu." };
  const p = z
    .object({ fullName: z.string().trim().min(2, "Nama minimal 2 huruf").max(60), email, password: strongPassword, confirm: z.string() })
    .refine((d) => d.password === d.confirm, "Konfirmasi kata sandi tidak sama")
    .safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Data belum lengkap" };
  const { data, error } = await (await createClient()).auth.signUp({
    email: p.data.email,
    password: p.data.password,
    // terms_accepted is recorded as terms_accepted_at by the handle_new_user trigger.
    options: { data: { full_name: p.data.fullName, terms_accepted: "true" }, captchaToken: raw.captchaToken },
  });
  if (error) return { ok: false, error: /already registered|already exists/i.test(error.message) ? TAKEN : friendly(error.message) };
  if (data.user && data.user.identities?.length === 0) return { ok: false, error: TAKEN };
  return { ok: true };
}

/** Passwordless: email a one-time code (creates the account on first use). */
export async function sendCode(raw: { email: string; captchaToken?: string }): Promise<AuthResult> {
  const p = email.safeParse(raw.email);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Format email belum benar" };
  const { error } = await (await createClient()).auth.signInWithOtp({ email: p.data, options: { shouldCreateUser: true, captchaToken: raw.captchaToken } });
  if (error) return { ok: false, error: friendly(error.message) };
  return { ok: true };
}

export async function sendReset(raw: { email: string; captchaToken?: string }): Promise<AuthResult> {
  const p = email.safeParse(raw.email);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Format email belum benar" };
  const { error } = await (await createClient()).auth.resetPasswordForEmail(p.data, { captchaToken: raw.captchaToken });
  if (error && !/not found/i.test(error.message)) return { ok: false, error: friendly(error.message) };
  return { ok: true };
}

export async function verifyCode(raw: { email: string; token: string; type: CodeType; next?: string }): Promise<AuthResult> {
  const p = z
    .object({ email, token: z.string().trim().regex(/^\d{6,10}$/, "Kode berupa angka dari email"), type: z.enum(["signup", "email", "recovery"]) })
    .safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Kode belum benar" };
  const { error } = await (await createClient()).auth.verifyOtp(p.data);
  if (error) return { ok: false, error: friendly(error.message) };
  if (p.data.type === "recovery") return { ok: true, to: `/masuk/sandi-baru?next=${encodeURIComponent(safeNext(raw.next) ?? "")}` };
  return { ok: true, to: await afterSignIn(raw.next) };
}

/** After a recovery code: the user is signed in and sets a new password. */
export async function setNewPassword(raw: { password: string; confirm: string; next?: string }): Promise<AuthResult> {
  const p = strongPassword.safeParse(raw.password);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Kata sandi belum valid" };
  if (raw.password !== raw.confirm) return { ok: false, error: "Konfirmasi kata sandi tidak sama" };
  const { error } = await (await createClient()).auth.updateUser({ password: p.data });
  if (error) return { ok: false, error: friendly(error.message) };
  return { ok: true, to: await afterSignIn(raw.next) };
}

/** Google OAuth (PKCE): returns the provider URL; /auth/confirm finishes the sign-in. */
export async function googleUrl(next?: string): Promise<AuthResult> {
  const target = new URL("/auth/confirm", await siteUrl());
  const safe = safeNext(next);
  if (safe) target.searchParams.set("next", safe);
  const { data, error } = await (await createClient()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: target.toString(), skipBrowserRedirect: true },
  });
  if (error || !data.url) return { ok: false, error: "Masuk dengan Google belum tersedia." };
  return { ok: true, to: data.url };
}

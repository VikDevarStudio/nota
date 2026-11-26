import { z } from "zod";

/** Sign-up / new-password rules, shared by the form checklist and the server. Mirror them in Supabase Auth → Password requirements. */
export const PASSWORD_RULES = [
  { label: "Minimal 8 karakter", test: (p: string) => p.length >= 8 },
  { label: "Huruf besar dan kecil", test: (p: string) => /[A-Z]/.test(p) && /[a-z]/.test(p) },
  { label: "Angka", test: (p: string) => /\d/.test(p) },
  { label: "Simbol, misalnya @ # ! -", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

export const strongPassword = z
  .string()
  .max(72, "Kata sandi maksimal 72 karakter")
  .refine((p) => PASSWORD_RULES.every((r) => r.test(p)), "Kata sandi belum memenuhi semua syarat");

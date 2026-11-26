"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type MagicLinkState = { status: "idle" | "sent" | "error"; message?: string; email?: string };

const schema = z.object({
  email: z.email("Format email belum benar"),
  fullName: z.string().trim().max(60).optional(),
  role: z.enum(["customer", "owner"]).default("customer"),
  next: z.string().optional(),
});

async function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const h = await headers();
  return h.get("origin") ?? `http://${h.get("host") ?? "localhost:3000"}`;
}

function friendly(message: string) {
  if (/rate limit/i.test(message)) return "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.";
  if (/smtp|sending/i.test(message)) return "Email gagal dikirim. Coba lagi beberapa saat lagi.";
  return "Gagal mengirim tautan masuk. Coba lagi.";
}

/** Sends a magic link. Owners sign up with role metadata (applied only when the account is new). */
export async function sendMagicLink(_prev: MagicLinkState, formData: FormData): Promise<MagicLinkState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    fullName: formData.get("fullName") || undefined,
    role: formData.get("role") || undefined,
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Data belum lengkap" };

  const { email, fullName, role, next } = parsed.data;
  const target = new URL("/auth/confirm", await siteUrl());
  const safe = safeNext(next) ?? (role === "owner" ? "/owner/ringkasan" : null);
  if (safe) target.searchParams.set("next", safe);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: target.toString(),
      shouldCreateUser: true,
      data: role === "owner" ? { role: "owner", full_name: fullName ?? "" } : { full_name: fullName ?? "" },
    },
  });
  if (error) return { status: "error", message: friendly(error.message), email };
  return { status: "sent", email };
}

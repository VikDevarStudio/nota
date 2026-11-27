import Constants from "expo-constants";
import { supabase } from "./supabase";

/** "customer" | "owner" — set by APP_VARIANT at build time (app.config.ts). */
export const APP: "customer" | "owner" = Constants.expoConfig?.extra?.app === "owner" ? "owner" : "customer";

/** The web deployment hosts the server logic (payments need the Midtrans server key). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "https://nota-smoky.vercel.app").replace(/\/$/, "");

export type ApiResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Calls /api/mobile/<action> with the signed-in user's JWT as Bearer token. */
export async function api<T = object>(action: string, body: object): Promise<ApiResult<T>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: "Masuk dulu." };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(`${API_URL}/api/mobile/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    return (await res.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: "Koneksi bermasalah. Cek internet lalu coba lagi." };
  } finally {
    clearTimeout(timer);
  }
}

/** Seed photos are web-relative ("/photos/x.jpg"); uploads are absolute Supabase URLs. */
export const photoUri = (u: string | null | undefined) => (u ? (u.startsWith("/") ? `${API_URL}${u}` : u) : undefined);

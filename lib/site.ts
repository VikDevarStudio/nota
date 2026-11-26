import "server-only";
import { headers } from "next/headers";

/** Absolute base URL for links we send out (magic link, Midtrans finish). Never trust headers in production. */
export async function siteUrl(): Promise<string> {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("NEXT_PUBLIC_SITE_URL belum diisi");
  const h = await headers();
  return `http://${h.get("host") ?? "localhost:3000"}`;
}

"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PaymentError, latestPayment, startPayment, syncPayment, type Payment } from "@/lib/payments";

export type PayResult = { ok: true; redirectUrl: string | null; status: Payment["status"] } | { ok: false; error: string };
export type CheckResult = { ok: true; status: Payment["status"] | null; attempts: number } | { ok: false; error: string };

async function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const h = await headers();
  return h.get("origin") ?? `http://${h.get("host") ?? "localhost:3000"}`;
}

/** Ownership check through RLS: the signed-in customer can only read their own order. */
async function ownOrder(orderId: string) {
  const user = await getCurrentUser();
  if (!user) throw new PaymentError("Masuk dulu untuk membayar.");
  const db = await createClient();
  const { data } = await db.from("orders").select("id, customer_id, payment_attempts").eq("id", orderId).maybeSingle();
  if (!data || data.customer_id !== user.id) throw new PaymentError("Pesanan tidak ditemukan.");
  return { user, order: data };
}

function message(e: unknown) {
  return e instanceof PaymentError ? e.message : "Terjadi kendala. Coba lagi.";
}

/** FR-08/FR-13: choose a method → Snap (sandbox) bill. Client then redirects to redirectUrl. */
export async function payOrder(orderId: string, method: "qris" | "transfer" | "ewallet"): Promise<PayResult> {
  try {
    const parsed = z.object({ orderId: z.uuid(), method: z.enum(["qris", "transfer", "ewallet"]) }).parse({ orderId, method });
    const { user } = await ownOrder(parsed.orderId);
    const payment = await startPayment({
      orderId: parsed.orderId,
      method: parsed.method,
      customerId: user.id,
      customerEmail: user.email,
      customerName: user.fullName,
      siteUrl: await siteUrl(),
    });
    return { ok: true, redirectUrl: payment.status === "lunas" ? null : payment.redirect_url, status: payment.status };
  } catch (e) {
    if (!(e instanceof PaymentError)) console.error("payOrder", e);
    return { ok: false, error: message(e) };
  }
}

/** "Saya sudah bayar" / return from Snap: ask Midtrans for the latest status of this order's bill. */
export async function checkPayment(orderId: string): Promise<CheckResult> {
  try {
    const { order } = await ownOrder(z.uuid().parse(orderId));
    const latest = await latestPayment(order.id);
    if (!latest) return { ok: true, status: null, attempts: order.payment_attempts };
    const synced = await syncPayment(latest.id);
    return { ok: true, status: synced?.status ?? latest.status, attempts: order.payment_attempts };
  } catch (e) {
    if (!(e instanceof PaymentError)) console.error("checkPayment", e);
    return { ok: false, error: message(e) };
  }
}

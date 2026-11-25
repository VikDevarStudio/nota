import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Enums } from "@/lib/database.types";

/**
 * Midtrans client, SANDBOX ONLY (project rule: no real money, ever).
 * Production is refused even if MIDTRANS_IS_PRODUCTION=true.
 */
const SNAP_URL = "https://app.sandbox.midtrans.com/snap/v1/transactions";
const API_URL = "https://api.sandbox.midtrans.com/v2";

export type PaymentMethod = Enums<"payment_method">;
export type PaymentStatus = Enums<"payment_status">;

function serverKey(): string {
  if (process.env.MIDTRANS_IS_PRODUCTION === "true") {
    throw new Error("Nota hanya memakai Midtrans Sandbox. MIDTRANS_IS_PRODUCTION harus false.");
  }
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error("MIDTRANS_SERVER_KEY belum diisi di .env.local");
  if (!key.startsWith("SB-")) throw new Error("MIDTRANS_SERVER_KEY bukan key Sandbox (harus diawali SB-).");
  return key;
}

function headers() {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Basic ${Buffer.from(`${serverKey()}:`).toString("base64")}`,
  };
}

/** Snap payment channels per Nota method (FR-12: transfer bank, QRIS, e-wallet). */
export const ENABLED_PAYMENTS: Record<PaymentMethod, string[]> = {
  qris: ["other_qris"],
  transfer: ["bca_va", "bni_va", "bri_va", "permata_va", "other_va"],
  ewallet: ["gopay", "shopeepay"],
};

export const PAYMENT_TTL_MINUTES = 15;

export type SnapInput = {
  midtransOrderId: string;
  amount: number;
  method: PaymentMethod;
  items: { id: string; name: string; price: number; quantity: number }[];
  customer: { email?: string | null; name?: string | null };
  finishUrl: string;
};

export async function createSnapTransaction(input: SnapInput): Promise<{ token: string; redirect_url: string }> {
  const itemsTotal = input.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const body = {
    transaction_details: { order_id: input.midtransOrderId, gross_amount: input.amount },
    // Midtrans requires item totals to equal gross_amount; skip the detail list if they ever diverge.
    item_details: itemsTotal === input.amount ? input.items.map((i) => ({ ...i, name: i.name.slice(0, 50) })) : undefined,
    customer_details: { email: input.customer.email ?? undefined, first_name: input.customer.name?.slice(0, 40) ?? undefined },
    enabled_payments: ENABLED_PAYMENTS[input.method],
    expiry: { unit: "minutes", duration: PAYMENT_TTL_MINUTES },
    callbacks: { finish: input.finishUrl },
  };
  const res = await fetch(SNAP_URL, { method: "POST", headers: headers(), body: JSON.stringify(body), cache: "no-store" });
  const json = (await res.json().catch(() => ({}))) as { token?: string; redirect_url?: string; error_messages?: string[] };
  if (!res.ok || !json.token || !json.redirect_url) {
    throw new Error(`Midtrans Snap ${res.status}: ${(json.error_messages ?? []).join("; ") || "gagal membuat tagihan"}`);
  }
  return { token: json.token, redirect_url: json.redirect_url };
}

export type MidtransStatus = {
  status_code: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
  gross_amount?: string;
};

/** GET /v2/{order_id}/status. Returns null when the transaction does not exist yet (customer never opened Snap). */
export async function getTransactionStatus(midtransOrderId: string): Promise<MidtransStatus | null> {
  const res = await fetch(`${API_URL}/${encodeURIComponent(midtransOrderId)}/status`, { headers: headers(), cache: "no-store" });
  const json = (await res.json().catch(() => ({}))) as MidtransStatus;
  if (json.status_code === "404") return null;
  if (!res.ok) throw new Error(`Midtrans status ${res.status}`);
  return json;
}

/** Best effort: expire a pending transaction so an old bill can't be paid after "Ganti metode". */
export async function expireTransaction(midtransOrderId: string): Promise<void> {
  await fetch(`${API_URL}/${encodeURIComponent(midtransOrderId)}/expire`, { method: "POST", headers: headers(), cache: "no-store" }).catch(() => undefined);
}

/** Midtrans transaction_status → Nota payment_status. */
export function mapStatus(s: MidtransStatus | null): PaymentStatus {
  if (!s?.transaction_status) return "belum_bayar";
  switch (s.transaction_status) {
    case "settlement":
      return "lunas";
    case "capture":
      return s.fraud_status === "accept" || !s.fraud_status ? "lunas" : "belum_bayar";
    case "pending":
    case "authorize":
      return "belum_bayar";
    case "expire":
      return "kedaluwarsa";
    case "deny":
    case "cancel":
    case "failure":
      return "gagal";
    default:
      return "belum_bayar";
  }
}

/**
 * Webhook signature: SHA512(order_id + status_code + gross_amount + key). Midtrans signs with the server key;
 * the newer dashboard also shows a "Signature Secret Key", so accept either.
 */
export function verifyNotificationSignature(n: { order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string }): boolean {
  if (!n.order_id || !n.status_code || !n.gross_amount || !n.signature_key) return false;
  const keys = [process.env.MIDTRANS_SERVER_KEY, process.env.MIDTRANS_SIGNATURE_KEY].filter(Boolean) as string[];
  const given = Buffer.from(n.signature_key, "hex");
  return keys.some((k) => {
    const expected = createHash("sha512").update(`${n.order_id}${n.status_code}${n.gross_amount}${k}`).digest();
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
}

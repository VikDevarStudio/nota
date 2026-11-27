import "server-only";
import type { Tables } from "@/lib/database.types";
import {
  PAYMENT_TTL_MINUTES,
  createSnapTransaction,
  expireTransaction,
  getTransactionStatus,
  mapStatus,
  type PaymentMethod,
} from "@/lib/midtrans";
import { createAdminClient } from "@/lib/supabase/admin";
import { depositDeadline } from "@/lib/data/reservations";

/**
 * FR-13 payment engine. Runs with the service role because clients may not write payments (RLS).
 * Every entry point re-checks ownership itself; amounts always come from the database.
 */
export const MAX_PAYMENT_ATTEMPTS = 3;

export type Payment = Tables<"payments">;
export class PaymentError extends Error {}

type Db = ReturnType<typeof createAdminClient>;

async function loadOrder(db: Db, orderId: string) {
  const { data, error } = await db
    .from("orders")
    .select("id, code, customer_id, restaurant_id, status, total, payment_attempts, items:order_items(menu_item_id, name, unit_price, qty)")
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new PaymentError("Pesanan tidak ditemukan.");
  return data;
}

/** Latest payment of an order (any status). */
export async function latestPayment(orderId: string, db: Db = createAdminClient()): Promise<Payment | null> {
  const { data } = await db.from("payments").select("*").eq("order_id", orderId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  return data ?? null;
}

/**
 * Start (or restart) payment for an order with a chosen method → Snap redirect URL.
 * Closes any open bill first ("Coba bayar lagi" / "Ganti metode") and counts the attempt (max 3).
 */
export async function startPayment(params: {
  orderId: string;
  method: PaymentMethod;
  customerId: string;
  customerEmail: string | null;
  customerName: string | null;
  siteUrl: string;
}): Promise<Payment> {
  const db = createAdminClient();
  const order = await loadOrder(db, params.orderId);
  if (order.customer_id !== params.customerId) throw new PaymentError("Pesanan ini bukan milikmu.");
  if (order.status === "dibatalkan" || order.status === "selesai") throw new PaymentError("Pesanan ini sudah ditutup.");

  const { data: paid } = await db.from("payments").select("id").eq("order_id", order.id).eq("status", "lunas").limit(1).maybeSingle();
  if (paid) throw new PaymentError("Pesanan ini sudah lunas.");

  const { data: settings } = await db.from("payment_settings").select("*").eq("restaurant_id", order.restaurant_id).maybeSingle();
  if (!settings?.online_enabled || !settings[params.method]) throw new PaymentError("Metode ini tidak tersedia di restoran ini.");

  // Close the open bill (if any). Re-sync first: it may have been paid a moment ago.
  const open = await db.from("payments").select("*").eq("order_id", order.id).eq("status", "belum_bayar").maybeSingle();
  if (open.data) {
    const synced = await syncPayment(open.data.id, db);
    if (synced?.status === "lunas") return synced;
    if (synced?.status === "belum_bayar") {
      await expireTransaction(open.data.id);
      await db.from("payments").update({ status: "kedaluwarsa", gateway_status: "closed_by_retry" }).eq("id", open.data.id);
    }
  }

  if (order.payment_attempts >= MAX_PAYMENT_ATTEMPTS) {
    throw new PaymentError(`Batas ${MAX_PAYMENT_ATTEMPTS} kali percobaan bayar sudah habis.`);
  }

  const expiresAt = new Date(Date.now() + PAYMENT_TTL_MINUTES * 60_000).toISOString();
  const { data: payment, error } = await db
    .from("payments")
    .insert({ order_id: order.id, method: params.method, amount: order.total, status: "belum_bayar", expires_at: expiresAt })
    .select("*")
    .single();
  if (error || !payment) throw new Error(error?.message ?? "Gagal membuat tagihan");

  try {
    const snap = await createSnapTransaction({
      midtransOrderId: payment.id,
      amount: order.total,
      method: params.method,
      items: order.items.map((i) => ({ id: i.menu_item_id ?? i.name, name: i.name, price: i.unit_price, quantity: i.qty })),
      customer: { email: params.customerEmail, name: params.customerName },
      finishUrl: `${params.siteUrl}/bayar/${order.id}`,
    });
    const { data: updated } = await db
      .from("payments")
      .update({ gateway_ref: snap.token, redirect_url: snap.redirect_url, gateway_status: "created" })
      .eq("id", payment.id)
      .select("*")
      .single();
    await db.from("orders").update({ payment_attempts: order.payment_attempts + 1 }).eq("id", order.id);
    return updated ?? payment;
  } catch (e) {
    // Gateway refused: drop the bill so the attempt is not counted.
    await db.from("payments").delete().eq("id", payment.id);
    throw e instanceof PaymentError ? e : new PaymentError("Midtrans belum bisa membuat tagihan. Coba lagi sebentar.");
  }
}

/**
 * Pull the truth from Midtrans and store it. Used by the webhook, the "Saya sudah bayar" button and the
 * return-from-Snap page. Never trusts data sent by the browser or the notification body.
 */
export async function syncPayment(paymentId: string, db: Db = createAdminClient()): Promise<Payment | null> {
  const { data: payment } = await db.from("payments").select("*").eq("id", paymentId).maybeSingle();
  if (!payment) return null;
  if (payment.status === "lunas") return payment;

  const remote = await getTransactionStatus(payment.id);
  let status = mapStatus(remote);
  // Never opened in Snap and past its deadline → expired locally.
  if (!remote && payment.expires_at && new Date(payment.expires_at).getTime() < Date.now()) status = "kedaluwarsa";

  const patch: Partial<Payment> = { gateway_status: remote?.transaction_status ?? payment.gateway_status };
  if (status !== payment.status) {
    patch.status = status;
    if (status === "lunas") patch.paid_at = new Date().toISOString();
  }
  const { data: updated } = await db.from("payments").update(patch).eq("id", payment.id).select("*").single();

  if ((status === "gagal" || status === "kedaluwarsa") && payment.order_id) await cancelIfOutOfAttempts(db, payment.order_id);
  return updated ?? payment;
}

/** FR-13 acceptance: after 3 failed / expired attempts the order is cancelled (trigger notifies both sides). */
async function cancelIfOutOfAttempts(db: Db, orderId: string) {
  const { data: order } = await db.from("orders").select("status, payment_attempts").eq("id", orderId).single();
  if (!order || order.payment_attempts < MAX_PAYMENT_ATTEMPTS || !["baru", "diproses"].includes(order.status)) return;
  const { data: open } = await db.from("payments").select("id").eq("order_id", orderId).in("status", ["belum_bayar", "lunas"]).limit(1);
  if (open && open.length > 0) return;
  await db.from("orders").update({ status: "dibatalkan", cancel_reason: `Pembayaran gagal ${MAX_PAYMENT_ATTEMPTS} kali` }).eq("id", orderId);
}

/** Called after an order is cancelled: expire any open bill at Midtrans so it can no longer be paid. */
export async function closeOpenPayments(orderId: string): Promise<void> {
  const db = createAdminClient();
  const { data: open } = await db.from("payments").select("id").eq("order_id", orderId).eq("status", "belum_bayar");
  for (const p of open ?? []) {
    const synced = await syncPayment(p.id, db); // it may have been paid seconds ago: keep that truth
    if (synced?.status === "belum_bayar") {
      await expireTransaction(p.id);
      await db.from("payments").update({ status: "kedaluwarsa", gateway_status: "closed_by_cancel" }).eq("id", p.id);
    }
  }
}

/** True when the order has a settled payment. */
export async function isPaid(orderId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("payments").select("id").eq("order_id", orderId).eq("status", "lunas").limit(1);
  return Boolean(data && data.length);
}

/**
 * FR-09 deposit for a reservation (default Rp50.000, deducted from the bill at the restaurant).
 * shortcut: no attempt limit for deposits (orders have 3); add a counter if abuse shows up.
 */
export async function startDepositPayment(params: {
  reservationId: string;
  method: PaymentMethod;
  customerId: string;
  customerEmail: string | null;
  customerName: string | null;
  siteUrl: string;
}): Promise<Payment> {
  const db = createAdminClient();
  const { data: v } = await db.from("reservations").select("id, code, customer_id, restaurant_id, status, deposit, created_at").eq("id", params.reservationId).maybeSingle();
  if (!v || v.customer_id !== params.customerId) throw new PaymentError("Reservasi tidak ditemukan.");
  if (!["menunggu", "dikonfirmasi"].includes(v.status)) throw new PaymentError("Reservasi ini sudah ditutup.");
  if (v.deposit <= 0) throw new PaymentError("Reservasi ini tidak butuh deposit.");
  if (Date.now() > Date.parse(depositDeadline(v.created_at))) throw new PaymentError("Batas waktu bayar deposit sudah lewat, buat reservasi baru.");

  const { data: settings } = await db.from("payment_settings").select("*").eq("restaurant_id", v.restaurant_id).maybeSingle();
  if (!settings?.online_enabled || !settings[params.method]) throw new PaymentError("Metode ini tidak tersedia di restoran ini.");

  const { data: bills } = await db.from("payments").select("id, status").eq("reservation_id", v.id).in("status", ["belum_bayar", "lunas"]);
  for (const b of bills ?? []) {
    const synced = b.status === "lunas" ? b : await syncPayment(b.id, db);
    if (synced?.status === "lunas") throw new PaymentError("Deposit sudah dibayar.");
    if (synced?.status !== "belum_bayar") continue;
    await expireTransaction(b.id);
    await db.from("payments").update({ status: "kedaluwarsa", gateway_status: "closed_by_retry" }).eq("id", b.id);
  }

  const expiresAt = new Date(Date.now() + PAYMENT_TTL_MINUTES * 60_000).toISOString();
  const { data: payment, error } = await db
    .from("payments")
    .insert({ reservation_id: v.id, method: params.method, amount: v.deposit, status: "belum_bayar", expires_at: expiresAt })
    .select("*")
    .single();
  if (error || !payment) throw new Error(error?.message ?? "Gagal membuat tagihan deposit");
  try {
    const snap = await createSnapTransaction({
      midtransOrderId: payment.id,
      amount: v.deposit,
      method: params.method,
      items: [{ id: "deposit", name: `Deposit reservasi ${v.code}`, price: v.deposit, quantity: 1 }],
      customer: { email: params.customerEmail, name: params.customerName },
      finishUrl: `${params.siteUrl}/reservasi/${v.id}`,
    });
    const { data: updated } = await db.from("payments").update({ gateway_ref: snap.token, redirect_url: snap.redirect_url, gateway_status: "created" }).eq("id", payment.id).select("*").single();
    return updated ?? payment;
  } catch (e) {
    await db.from("payments").delete().eq("id", payment.id);
    throw e instanceof PaymentError ? e : new PaymentError("Midtrans belum bisa membuat tagihan. Coba lagi sebentar.");
  }
}

/** Expire open deposit bills after a reservation is cancelled. */
export async function closeOpenDeposits(reservationId: string): Promise<void> {
  const db = createAdminClient();
  const { data: open } = await db.from("payments").select("id").eq("reservation_id", reservationId).eq("status", "belum_bayar");
  for (const p of open ?? []) {
    const synced = await syncPayment(p.id, db);
    if (synced?.status === "belum_bayar") {
      await expireTransaction(p.id);
      await db.from("payments").update({ status: "kedaluwarsa", gateway_status: "closed_by_cancel" }).eq("id", p.id);
    }
  }
}

/** Owner subscription price per 30 days (business case: Rp249 rb / outlet / month). */
export const SUBSCRIPTION_PRICE = 249_000;

/**
 * Owner pays the next 30 days of Nota for their outlet (any platform method; not the outlet's own settings).
 * One open bill at a time; reusing the flow of deposits. The DB trigger extends paid_until when it settles.
 */
export async function startSubscriptionPayment(params: {
  ownerId: string;
  method: PaymentMethod;
  ownerEmail: string | null;
  ownerName: string | null;
  siteUrl: string;
}): Promise<Payment> {
  const db = createAdminClient();
  const { data: r } = await db.from("restaurants").select("id, name").eq("owner_id", params.ownerId).maybeSingle();
  if (!r) throw new PaymentError("Lengkapi profil restoran dulu.");

  const { data: bills } = await db.from("payments").select("id, status").eq("subscription_restaurant_id", r.id).eq("status", "belum_bayar");
  for (const b of bills ?? []) {
    const synced = await syncPayment(b.id, db); // it may have been paid seconds ago
    if (synced?.status === "lunas") return synced;
    if (synced?.status !== "belum_bayar") continue;
    await expireTransaction(b.id);
    await db.from("payments").update({ status: "kedaluwarsa", gateway_status: "closed_by_retry" }).eq("id", b.id);
  }

  const expiresAt = new Date(Date.now() + PAYMENT_TTL_MINUTES * 60_000).toISOString();
  const { data: payment, error } = await db
    .from("payments")
    .insert({ subscription_restaurant_id: r.id, method: params.method, amount: SUBSCRIPTION_PRICE, status: "belum_bayar", expires_at: expiresAt })
    .select("*")
    .single();
  if (error || !payment) throw new Error(error?.message ?? "Gagal membuat tagihan langganan");
  try {
    const snap = await createSnapTransaction({
      midtransOrderId: payment.id,
      amount: SUBSCRIPTION_PRICE,
      method: params.method,
      items: [{ id: "langganan", name: `Langganan Nota 30 hari · ${r.name}`, price: SUBSCRIPTION_PRICE, quantity: 1 }],
      customer: { email: params.ownerEmail, name: params.ownerName },
      finishUrl: `${params.siteUrl}/owner/langganan`,
    });
    const { data: updated } = await db.from("payments").update({ gateway_ref: snap.token, redirect_url: snap.redirect_url, gateway_status: "created" }).eq("id", payment.id).select("*").single();
    return updated ?? payment;
  } catch (e) {
    await db.from("payments").delete().eq("id", payment.id);
    throw e instanceof PaymentError ? e : new PaymentError("Midtrans belum bisa membuat tagihan. Coba lagi sebentar.");
  }
}

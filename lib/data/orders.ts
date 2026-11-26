import "server-only";
import type { Enums, Tables } from "@/lib/database.types";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type OrderPayment = Pick<Tables<"payments">, "id" | "method" | "status" | "amount" | "paid_at" | "expires_at" | "redirect_url" | "created_at">;

export type OrderDetail = Tables<"orders"> & {
  items: Pick<Tables<"order_items">, "id" | "name" | "unit_price" | "qty" | "subtotal">[];
  restaurant: { name: string; slug: string } | null;
  table: { number: number } | null;
  payments: OrderPayment[];
  customer?: { full_name: string | null; username: string | null } | null;
};

/** Derived payment state for UI + filters (FR-14). */
export type PayState = "lunas" | "belum_bayar";
export function payState(o: Pick<OrderDetail, "payments">): PayState {
  return o.payments.some((p) => p.status === "lunas") ? "lunas" : "belum_bayar";
}
/** Newest payment first. */
export function latestOf(o: Pick<OrderDetail, "payments">): OrderPayment | null {
  return [...o.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
}

const SELECT =
  "*, items:order_items(id, name, unit_price, qty, subtotal), restaurant:restaurants(name, slug), table:tables(number), payments(id, method, status, amount, paid_at, expires_at, redirect_url, created_at)";

/** One order visible to the signed-in user (customer: own; owner: own restaurant's). RLS enforces it. */
export async function getOrder(id: string): Promise<OrderDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createClient();
  const { data, error } = await db.from("orders").select(`${SELECT}, customer:profiles(full_name, username)`).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as OrderDetail | null;
}

/** Signed-in customer's orders, newest first (FR-10 riwayat). */
export async function listMyOrders(limit = 30): Promise<OrderDetail[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const db = await createClient();
  const { data, error } = await db.from("orders").select(SELECT).eq("customer_id", user.id).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as OrderDetail[];
}

export type OwnerOrderFilter = { status?: Enums<"order_status"> | "aktif"; pay?: PayState };

/** Owner: orders of their restaurant (FR-05), filterable by status and payment state (FR-14). */
export async function listRestaurantOrders(filter: OwnerOrderFilter = {}, limit = 100): Promise<OrderDetail[]> {
  const user = await requireRole("owner");
  const db = await createClient();
  const { data: r } = await db.from("restaurants").select("id").eq("owner_id", user.id).maybeSingle();
  if (!r) return [];
  let q = db.from("orders").select(`${SELECT}, customer:profiles(full_name, username)`).eq("restaurant_id", r.id).order("created_at", { ascending: false }).limit(limit);
  if (filter.status === "aktif") q = q.in("status", ["baru", "diproses", "siap"]);
  else if (filter.status) q = q.eq("status", filter.status);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const orders = (data ?? []) as OrderDetail[];
  return filter.pay ? orders.filter((o) => payState(o) === filter.pay) : orders;
}

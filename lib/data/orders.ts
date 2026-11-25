import "server-only";
import type { Tables } from "@/lib/database.types";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type OrderDetail = Tables<"orders"> & {
  items: Pick<Tables<"order_items">, "id" | "name" | "unit_price" | "qty" | "subtotal">[];
  restaurant: { name: string; slug: string } | null;
  table: { number: number } | null;
};

const SELECT = "*, items:order_items(id, name, unit_price, qty, subtotal), restaurant:restaurants(name, slug), table:tables(number)";

/** One order visible to the signed-in user (customer: own; owner: own restaurant's). RLS enforces it. */
export async function getOrder(id: string): Promise<OrderDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createClient();
  const { data, error } = await db.from("orders").select(SELECT).eq("id", id).maybeSingle();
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

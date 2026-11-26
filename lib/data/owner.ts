import "server-only";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Category, DiningTable, MenuItem, PaymentSettings } from "./catalog";
import type { Tables } from "@/lib/database.types";

export type OwnerRestaurant = Tables<"restaurants"> & {
  categories: Category[];
  items: MenuItem[];
  tables: (DiningTable & { qr_token: string })[];
  payment: PaymentSettings | null;
};

/** The signed-in owner's restaurant (null before setup step 1). Must run inside <Suspense>. */
export async function getMyRestaurant(): Promise<OwnerRestaurant | null> {
  const user = await requireRole("owner");
  const db = await createClient();
  const { data: r, error } = await db.from("restaurants").select("*").eq("owner_id", user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!r) return null;
  const [cats, items, tables, pay] = await Promise.all([
    db.from("categories").select("id, name, sort").eq("restaurant_id", r.id).order("sort"),
    db.from("menu_items").select("id, name, description, price, photo_url, is_available, category_id, sort").eq("restaurant_id", r.id).order("sort"),
    db.from("tables").select("id, number, capacity, active, reservable, qr_token").eq("restaurant_id", r.id).order("number"),
    // Bank numbers are not readable through RLS grants; r.id is the caller's own restaurant (RLS above).
    createAdminClient().from("payment_settings").select("online_enabled, qris, transfer, ewallet, bank_name, bank_account, bank_holder, ewallet_number").eq("restaurant_id", r.id).maybeSingle(),
  ]);
  for (const res of [cats, items, tables, pay]) if (res.error) throw new Error(res.error.message);
  return { ...r, categories: cats.data ?? [], items: items.data ?? [], tables: tables.data ?? [], payment: pay.data ?? null };
}

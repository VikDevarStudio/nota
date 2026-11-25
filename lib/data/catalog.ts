import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Tables } from "@/lib/database.types";
import { createPublicClient } from "@/lib/supabase/public";

/** Public catalogue (FR-07). Cached; owner mutations call updateTag(CATALOG_TAG). */
export const CATALOG_TAG = "catalog";

export type RestaurantCard = Pick<Tables<"restaurants">, "id" | "name" | "slug" | "cuisine" | "address" | "photo_url" | "is_open" | "opening_hours">;
export type MenuItem = Pick<Tables<"menu_items">, "id" | "name" | "description" | "price" | "photo_url" | "is_available" | "category_id" | "sort">;
export type Category = Pick<Tables<"categories">, "id" | "name" | "sort">;
export type DiningTable = Pick<Tables<"tables">, "id" | "number" | "capacity" | "active" | "reservable">;
export type PaymentSettings = Omit<Tables<"payment_settings">, "restaurant_id">;

export type RestaurantDetail = RestaurantCard & {
  categories: Category[];
  items: MenuItem[];
  tables: DiningTable[];
  payment: PaymentSettings | null;
};

const CARD = "id, name, slug, cuisine, address, photo_url, is_open, opening_hours";

function hasEnv() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export async function listRestaurants(): Promise<RestaurantCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  if (!hasEnv()) return [];
  const { data, error } = await createPublicClient().from("restaurants").select(CARD).order("is_open", { ascending: false }).order("name");
  if (error) throw new Error(error.message);
  return data;
}

export type SearchResult = {
  restaurants: RestaurantCard[];
  items: (MenuItem & { restaurant: Pick<RestaurantCard, "name" | "slug"> })[];
};

/** Search restaurant name / cuisine and menu item names (case-insensitive). */
export async function searchCatalog(rawQuery: string): Promise<SearchResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const q = rawQuery.trim().slice(0, 60).replace(/[%_,()]/g, " ");
  if (!hasEnv() || q.length < 2) return { restaurants: [], items: [] };
  const db = createPublicClient();
  const pattern = `%${q}%`;
  const [r, i] = await Promise.all([
    db.from("restaurants").select(CARD).or(`name.ilike.${pattern},cuisine.ilike.${pattern}`).order("name").limit(20),
    db
      .from("menu_items")
      .select("id, name, description, price, photo_url, is_available, category_id, sort, restaurant:restaurants!inner(name, slug)")
      .ilike("name", pattern)
      .order("name")
      .limit(30),
  ]);
  if (r.error) throw new Error(r.error.message);
  if (i.error) throw new Error(i.error.message);
  return { restaurants: r.data, items: i.data };
}

export async function getRestaurantBySlug(slug: string): Promise<RestaurantDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  if (!hasEnv()) return null;
  const db = createPublicClient();
  const { data: r, error } = await db.from("restaurants").select(CARD).eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!r) return null;
  const [cats, items, tables, pay] = await Promise.all([
    db.from("categories").select("id, name, sort").eq("restaurant_id", r.id).order("sort"),
    db.from("menu_items").select("id, name, description, price, photo_url, is_available, category_id, sort").eq("restaurant_id", r.id).order("sort"),
    db.from("tables").select("id, number, capacity, active, reservable").eq("restaurant_id", r.id).order("number"),
    db.from("payment_settings").select("online_enabled, qris, transfer, ewallet, bank_name, bank_account, bank_holder, ewallet_number").eq("restaurant_id", r.id).maybeSingle(),
  ]);
  for (const res of [cats, items, tables, pay]) if (res.error) throw new Error(res.error.message);
  return { ...r, categories: cats.data ?? [], items: items.data ?? [], tables: tables.data ?? [], payment: pay.data ?? null };
}

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type OpeningHours = Partial<Record<(typeof DAYS)[number], { open: string; close: string }>>;

/** "Buka sampai 21.00" / "Tutup" for today's hours (Asia/Jakarta). Pure: pass `now`. */
export function hoursLabel(hours: unknown, isOpen: boolean, now: Date): string {
  if (!isOpen) return "Tutup";
  const h = (hours ?? {}) as OpeningHours;
  const day = DAYS[new Date(now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" })).getDay()];
  const today = h[day];
  return today ? `Buka sampai ${today.close.replace(":", ".")}` : "Buka";
}

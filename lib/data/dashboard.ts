import "server-only";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Dashboard = {
  date: string; // YYYY-MM-DD (Asia/Jakarta)
  ordersToday: number; // not cancelled
  revenueToday: number; // paid (lunas) orders created today
  topItems: { name: string; qty: number }[];
  reservationsToday: number; // menunggu + dikonfirmasi
};

/** "YYYY-MM-DD" for Jakarta; `now` passed in so callers decide when (request time). */
export function jakartaDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

/**
 * FR-06 owner dashboard for today. Aggregated in TS from today's rows.
 * shortcut: fine for one outlet's daily volume; move to a SQL view if a day exceeds ~1000 orders.
 */
export async function getDashboard(): Promise<Dashboard | null> {
  const user = await requireRole("owner");
  const db = await createClient(); // awaits io(), so reading the clock below is request-time
  const now = new Date();
  const { data: r } = await db.from("restaurants").select("id").eq("owner_id", user.id).maybeSingle();
  if (!r) return null;
  const date = jakartaDate(now);
  const start = new Date(`${date}T00:00:00+07:00`).toISOString();

  const [orders, reservations] = await Promise.all([
    db.from("orders").select("status, total, items:order_items(name, qty), payments(status)").eq("restaurant_id", r.id).gte("created_at", start).limit(1000),
    db.from("reservations").select("id", { count: "exact", head: true }).eq("restaurant_id", r.id).eq("date", date).in("status", ["menunggu", "dikonfirmasi"]),
  ]);
  if (orders.error) throw new Error(orders.error.message);

  const live = (orders.data ?? []).filter((o) => o.status !== "dibatalkan");
  const qty = new Map<string, number>();
  for (const o of live) for (const i of o.items) qty.set(i.name, (qty.get(i.name) ?? 0) + i.qty);

  return {
    date,
    ordersToday: live.length,
    revenueToday: live.filter((o) => o.payments.some((p) => p.status === "lunas")).reduce((s, o) => s + o.total, 0),
    topItems: [...qty].map(([name, q]) => ({ name, qty: q })).sort((a, b) => b.qty - a.qty).slice(0, 5),
    reservationsToday: reservations.count ?? 0,
  };
}

import "server-only";
import type { Tables } from "@/lib/database.types";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { OrderPayment } from "./orders";

export type ReservationDetail = Tables<"reservations"> & {
  restaurant: { name: string; slug: string } | null;
  table: { number: number } | null;
  payments: OrderPayment[];
  customer?: { full_name: string | null; username: string | null } | null;
};

const SELECT =
  "*, restaurant:restaurants(name, slug), table:tables(number), payments(id, method, status, amount, paid_at, expires_at, redirect_url, created_at)";

/** Unpaid reservations auto-cancel after this (DB cron `expire_unpaid_reservations`). */
export const HOLD_MINUTES = 15;
export const depositDeadline = (createdAt: string) => new Date(Date.parse(createdAt) + HOLD_MINUTES * 60_000).toISOString();
/** Cancelled without a paid deposit = expired/abandoned; keep them out of the lists. */
const visible = (r: ReservationDetail) => r.status !== "dibatalkan" || depositPaid(r);

export const depositPaid = (r: Pick<ReservationDetail, "payments">) => r.payments.some((p) => p.status === "lunas");

/** One reservation (customer: own; owner: own restaurant's) — RLS enforces it. */
export async function getReservation(id: string): Promise<ReservationDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createClient();
  const { data, error } = await db.from("reservations").select(`${SELECT}, customer:profiles(full_name, username)`).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as ReservationDetail | null;
}

export async function listMyReservations(): Promise<ReservationDetail[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const db = await createClient();
  const { data, error } = await db.from("reservations").select(SELECT).eq("customer_id", user.id).order("date", { ascending: false }).order("time", { ascending: false }).limit(50);
  if (error) throw new Error(error.message);
  return ((data ?? []) as ReservationDetail[]).filter(visible);
}

/** Owner: reservations of their restaurant from `fromDate` (YYYY-MM-DD, Jakarta) onward, soonest first. */
export async function listRestaurantReservations(fromDate: string): Promise<ReservationDetail[]> {
  const user = await requireRole("owner");
  const db = await createClient();
  const { data: r } = await db.from("restaurants").select("id").eq("owner_id", user.id).maybeSingle();
  if (!r) return [];
  const { data, error } = await db
    .from("reservations")
    .select(`${SELECT}, customer:profiles(full_name, username)`)
    .eq("restaurant_id", r.id)
    .gte("date", fromDate)
    .order("date")
    .order("time")
    .limit(100);
  if (error) throw new Error(error.message);
  return ((data ?? []) as ReservationDetail[]).filter(visible);
}

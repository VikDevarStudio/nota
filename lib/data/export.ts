import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Data portability (UU PDP): everything we hold about the signed-in user, read through RLS. */
export async function exportMyData() {
  const user = await getCurrentUser();
  if (!user) return null;
  const db = await createClient();
  const [profile, orders, reservations, notifications] = await Promise.all([
    db.from("profiles").select("full_name, username, phone, role, created_at, terms_accepted_at").eq("id", user.id).maybeSingle(),
    db.from("orders").select("code, status, type, total, discount, note, created_at, restaurant:restaurants(name), items:order_items(name, unit_price, qty), payments(method, status, amount, paid_at)").eq("customer_id", user.id),
    db.from("reservations").select("code, status, date, time, party_size, deposit, note, created_at, restaurant:restaurants(name)").eq("customer_id", user.id),
    db.from("notifications").select("title, body, created_at, read").eq("user_id", user.id),
  ]);
  return {
    exported_at: new Date().toISOString(),
    email: user.email,
    profile: profile.data,
    orders: orders.data ?? [],
    reservations: reservations.data ?? [],
    notifications: notifications.data ?? [],
  };
}

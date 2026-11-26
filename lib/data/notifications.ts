import "server-only";
import type { Tables } from "@/lib/database.types";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Notification = Tables<"notifications">;
/** One account can be owner + customer; owner notifications are the ones linking into /owner. */
export type NotifScope = "owner" | "customer";

/** FR-11: the signed-in user's notifications for one app (RLS: own rows only). */
export async function listMyNotifications(scope: NotifScope, limit = 50): Promise<Notification[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const db = await createClient();
  const q = db.from("notifications").select("*").eq("user_id", user.id);
  const { data, error } = await (scope === "owner" ? q.like("link", "/owner%") : q.not("link", "like", "/owner%"))
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function unreadCount(scope: NotifScope): Promise<number> {
  const user = await getCurrentUser();
  if (!user) return 0;
  const db = await createClient();
  const q = db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false);
  const { count } = await (scope === "owner" ? q.like("link", "/owner%") : q.not("link", "like", "/owner%"));
  return count ?? 0;
}

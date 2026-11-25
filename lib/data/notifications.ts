import "server-only";
import type { Tables } from "@/lib/database.types";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Notification = Tables<"notifications">;

/** FR-11: the signed-in user's notifications (RLS: own rows only). */
export async function listMyNotifications(limit = 50): Promise<Notification[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const db = await createClient();
  const { data, error } = await db.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function unreadCount(): Promise<number> {
  const user = await getCurrentUser();
  if (!user) return 0;
  const db = await createClient();
  const { count } = await db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false);
  return count ?? 0;
}

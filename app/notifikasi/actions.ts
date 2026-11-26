"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** FR-11: mark one / all of the caller's notifications as read (RLS + column grant: only `read`). */
export async function markNotificationRead(id: string): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user || !z.uuid().safeParse(id).success) return { ok: false };
  const db = await createClient();
  const { error } = await db.from("notifications").update({ read: true }).eq("id", id).eq("user_id", user.id);
  return { ok: !error };
}

export async function markAllNotificationsRead(scope: "owner" | "customer"): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const db = await createClient();
  const q = db.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  const { error } = await (scope === "owner" ? q.like("link", "/owner%") : q.not("link", "like", "/owner%"));
  return { ok: !error };
}

import "server-only";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Subscription = {
  restaurantId: string;
  /** "belum" = trial never started and never paid (owner must choose a plan). */
  state: "belum" | "trial" | "aktif" | "berakhir";
  activeUntil: string | null; // ISO
  daysLeft: number; // 0 when expired
  history: { id: string; status: string; amount: number; method: string; paid_at: string | null; created_at: string; redirect_url: string | null }[];
};

/** The signed-in owner's subscription (null before the restaurant exists). Reads through RLS. */
export async function getMySubscription(): Promise<Subscription | null> {
  const user = await requireRole("owner");
  const db = await createClient(); // awaits io(): reading the clock below is request-time
  const { data: r } = await db.from("restaurants").select("id, trial_ends_at, paid_until").eq("owner_id", user.id).maybeSingle();
  if (!r) return null;
  const until = Math.max(r.trial_ends_at ? Date.parse(r.trial_ends_at) : 0, r.paid_until ? Date.parse(r.paid_until) : 0);
  const left = until - Date.now();
  const { data: history } = await db
    .from("payments")
    .select("id, status, amount, method, paid_at, created_at, redirect_url")
    .eq("subscription_restaurant_id", r.id)
    .order("created_at", { ascending: false })
    .limit(12);
  return {
    restaurantId: r.id,
    state: !until ? "belum" : left <= 0 ? "berakhir" : r.paid_until && Date.parse(r.paid_until) >= until ? "aktif" : "trial",
    activeUntil: until ? new Date(until).toISOString() : null,
    daysLeft: Math.max(0, Math.ceil(left / 86_400_000)),
    history: history ?? [],
  };
}

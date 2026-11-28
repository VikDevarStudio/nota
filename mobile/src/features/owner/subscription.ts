import { api } from "@/lib/api";
import { useLive } from "./data";

export type Subscription = {
  restaurantId: string;
  /** "belum" = trial never started and never paid (owner must pick a plan). */
  state: "belum" | "trial" | "aktif" | "berakhir";
  activeUntil: string | null;
  daysLeft: number;
  history: { id: string; status: string; amount: number; method: string; paid_at: string | null; created_at: string; redirect_url: string | null }[];
};

export const SUB_PRICE = 249_000;

/** Owner subscription via the web bridge (refreshes on focus and when the app returns to the foreground). */
export function useSubscription() {
  return useLive(async () => {
    const r = await api<{ subscription: Subscription | null }>("getSubscription", {});
    if (!r.ok) throw new Error(r.error);
    return r.subscription;
  });
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });

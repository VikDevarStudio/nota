import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { supabase } from "@/lib/supabase";

/* Row shapes + selects copied from nota/lib/data/*.ts (RLS limits rows to the signed-in user). */

export type OpeningHours = Partial<Record<"sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat", { open: string; close: string }>>;
export type RestaurantCard = { id: string; name: string; slug: string; cuisine: string | null; address: string | null; photo_url: string | null; is_open: boolean; opening_hours: OpeningHours | null };
export type MenuItem = { id: string; name: string; description: string | null; price: number; photo_url: string | null; is_available: boolean; category_id: string | null; sort: number };
export type PayMethod = "qris" | "transfer" | "ewallet";
export type PayStatus = "belum_bayar" | "lunas" | "gagal" | "kedaluwarsa";
export type Payment = { id: string; method: string; status: PayStatus; amount: number; paid_at: string | null; expires_at: string | null; redirect_url: string | null; created_at: string };
export type OrderStatus = "baru" | "diproses" | "siap" | "selesai" | "dibatalkan";
export type Order = {
  id: string; code: string; status: OrderStatus; type: "dine_in" | "bawa_pulang"; total: number; discount: number; note: string | null;
  cancel_reason: string | null; created_at: string; restaurant_id: string; payment_attempts: number;
  items: { id: string; name: string; unit_price: number; qty: number; subtotal: number | null }[];
  restaurant: { name: string; slug: string } | null; table: { number: number } | null; payments: Payment[];
};
export type ReservationStatus = "menunggu" | "dikonfirmasi" | "selesai" | "dibatalkan";
export type Reservation = {
  id: string; code: string; status: ReservationStatus; date: string; time: string; party_size: number; note: string | null; deposit: number;
  created_at: string; restaurant_id: string; restaurant: { name: string; slug: string } | null; table: { number: number } | null; payments: Payment[];
};

export const CARD = "id, name, slug, cuisine, address, photo_url, is_open, opening_hours";
const PAYMENTS = "payments(id, method, status, amount, paid_at, expires_at, redirect_url, created_at)";
export const ORDER_SELECT = `*, items:order_items(id, name, unit_price, qty, subtotal), restaurant:restaurants(name, slug), table:tables(number), ${PAYMENTS}`;
export const RESERVATION_SELECT = `*, restaurant:restaurants(name, slug), table:tables(number), ${PAYMENTS}`;

export const MAX_PAYMENT_ATTEMPTS = 3;
export const DEPOSIT = 50000;
export const HOLD_MINUTES = 15;
export const SIMULATOR_URL = "https://simulator.sandbox.midtrans.com";

export const isPaid = (x: { payments: Payment[] }) => x.payments.some((p) => p.status === "lunas");
export const latestOf = (x: { payments: Payment[] }) => [...x.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
export const depositDeadline = (createdAt: string) => new Date(Date.parse(createdAt) + HOLD_MINUTES * 60_000).toISOString();

export const METHOD_LABEL: Record<PayMethod, string> = { qris: "QRIS", transfer: "Transfer bank", ewallet: "E-wallet" };
export const methodLabel = (m: string | null | undefined) => (m && m in METHOD_LABEL ? METHOD_LABEL[m as PayMethod] : "Pembayaran online");

/** Methods the restaurant accepts online (payment_settings flags are public; bank numbers are not). */
export async function payMethods(restaurantId: string): Promise<PayMethod[]> {
  const { data } = await supabase.from("payment_settings").select("online_enabled, qris, transfer, ewallet").eq("restaurant_id", restaurantId).maybeSingle();
  return data?.online_enabled ? (["qris", "transfer", "ewallet"] as const).filter((m) => data[m]) : [];
}

const KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export const DAY = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Jakarta is UTC+7 all year (no DST), so plain offset math avoids relying on Hermes Intl time zones. */
export function jakartaNow() {
  const iso = new Date(Date.now() + 7 * 3600_000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}
export const dayKey = (date: string) => KEYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

/** "Buka sampai 21.00" for today, like nota/lib/hours.ts. */
export function hoursLabel(hours: OpeningHours | null, isOpen: boolean) {
  if (!isOpen) return "Tutup";
  const today = hours?.[dayKey(jakartaNow().date)];
  return today ? `Buka sampai ${today.close.replace(":", ".")}` : "Buka";
}

export function dayLabel(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return `${DAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
}
/** "Sab 30 Nov · 19.00 · 4 orang" */
export const reservationLine = (r: Pick<Reservation, "date" | "time" | "party_size">) => `${dayLabel(r.date)} · ${r.time.slice(0, 5).replace(":", ".")} · ${r.party_size} orang`;

type Watch = { table: string; filter?: string };

/**
 * Loads data and keeps it fresh: on screen focus, when the app returns to the foreground,
 * and on Supabase realtime changes to the watched tables. `key` identifies what is loaded.
 */
export function useLive<T>(key: string, load: () => Promise<T>, watch: Watch[] = []) {
  const [state, setState] = useState<{ key: string; data: T } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async () => {
    try {
      const data = await loadRef.current();
      setState({ key, data });
      setError(null);
    } catch {
      setError("Gagal memuat. Tarik ke bawah untuk coba lagi.");
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && reload());
    return () => sub.remove();
  }, [reload]);
  useRealtime(watch, reload);

  return { data: state?.key === key ? state.data : undefined, error, reload };
}

/** Calls `onChange` on any realtime change to the watched tables (RLS filters the events). */
export function useRealtime(watch: Watch[], onChange: () => void) {
  const watchKey = JSON.stringify(watch);
  const ref = useRef(onChange);
  useEffect(() => {
    ref.current = onChange;
  });
  useEffect(() => {
    const list = JSON.parse(watchKey) as Watch[];
    if (!list.length) return;
    const ch = supabase.channel(`x-${Math.random()}`);
    for (const w of list) ch.on("postgres_changes" as never, { event: "*", schema: "public", table: w.table, filter: w.filter }, () => ref.current());
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [watchKey]);
}

/** Throws on a Supabase error so useLive shows the error state. */
export function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

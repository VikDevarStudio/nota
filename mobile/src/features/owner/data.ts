import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { supabase } from "@/lib/supabase";

/** Row shapes the owner screens read (mirrors nota/lib/data/*). */
export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  cuisine: string | null;
  photo_url: string | null;
  is_open: boolean;
  opening_hours: Record<string, { open?: string; close?: string }> | null;
  setup_step: number;
  trial_ends_at: string | null;
  paid_until: string | null;
};
export type Category = { id: string; name: string; sort: number };
export type MenuItem = { id: string; name: string; description: string | null; price: number; photo_url: string | null; is_available: boolean; category_id: string | null; sort: number };
export type DiningTable = { id: string; number: number; capacity: number; active: boolean; reservable: boolean };
export type OrderStatus = "baru" | "diproses" | "siap" | "selesai" | "dibatalkan";
export type PayMethod = "qris" | "transfer" | "ewallet";
export type Payment = { id: string; method: PayMethod; status: string; amount: number; paid_at: string | null; created_at: string };
export type Person = { full_name: string | null; username: string | null } | null;
export type Order = {
  id: string;
  code: string;
  type: "dine_in" | "bawa_pulang";
  status: OrderStatus;
  total: number;
  discount: number;
  note: string | null;
  cancel_reason: string | null;
  created_at: string;
  items: { id: string; name: string; unit_price: number; qty: number; subtotal: number | null }[];
  table: { number: number } | null;
  payments: Payment[];
  customer: Person;
};
export type Reservation = {
  id: string;
  code: string;
  date: string;
  time: string;
  party_size: number;
  status: "menunggu" | "dikonfirmasi" | "selesai" | "dibatalkan";
  table: { number: number } | null;
  payments: Payment[];
  customer: Person;
};
export type Notification = { id: string; title: string; body: string | null; link: string | null; read: boolean; created_at: string };

export const ORDER_SELECT =
  "*, items:order_items(id, name, unit_price, qty, subtotal), table:tables(number), payments(id, method, status, amount, paid_at, created_at), customer:profiles(full_name, username)";
export const RESERVATION_SELECT = "*, table:tables(number), payments(id, method, status, amount, paid_at, created_at), customer:profiles(full_name, username)";

export const METHOD_LABEL: Record<PayMethod, string> = { qris: "QRIS", transfer: "Transfer bank", ewallet: "E-wallet" };
export const isPaid = (o: { payments: { status: string }[] }) => o.payments.some((p) => p.status === "lunas");
export const paidPayment = (o: { payments: Payment[] }) =>
  o.payments.filter((p) => p.status === "lunas").sort((a, b) => (b.paid_at ?? "").localeCompare(a.paid_at ?? ""))[0] ?? null;

/** "YYYY-MM-DD" in Asia/Jakarta. */
export const jakartaDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);

/** Same wording as web dbError(). */
export function dbError(message: string) {
  if (/Langganan berakhir/.test(message)) return "Langganan berakhir. Perpanjang dulu di Pengaturan → Langganan untuk membuka restoran.";
  if (/duplicate key|unique/i.test(message)) return "Data sudah ada (nama atau nomor sama).";
  if (/row-level security|permission/i.test(message)) return "Kamu tidak punya akses untuk mengubah ini.";
  return "Gagal menyimpan. Coba lagi.";
}

/** Mirrors web bumpSetup: setup_step only moves forward. Returns an error message or null. */
export async function bumpSetup(r: Pick<Restaurant, "id" | "setup_step">, reached: number): Promise<string | null> {
  if (reached <= r.setup_step) return null;
  const { error } = await supabase.from("restaurants").update({ setup_step: reached }).eq("id", r.id);
  return error ? dbError(error.message) : null;
}

type Watch = { table: string; filter?: string };

/** Loads on focus, when the app returns to the foreground, and on realtime changes of `watch`. */
export function useLive<T>(load: () => Promise<T>, watch: Watch[] = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadRef = useRef(load);
  loadRef.current = load;
  const reqId = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++reqId.current; // ignore responses that finish after a newer request (e.g. a filter change)
    try {
      const next = await loadRef.current();
      if (id !== reqId.current) return;
      setData(next);
      setError(null);
    } catch {
      if (id === reqId.current) setError("Gagal memuat. Tarik ke bawah untuk coba lagi.");
    }
  }, []);
  const pull = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && refresh());
    return () => sub.remove();
  }, [refresh]);

  const key = JSON.stringify(watch);
  useEffect(() => {
    const list: Watch[] = JSON.parse(key);
    if (!list.length || list.some((w) => w.filter?.endsWith("eq.undefined"))) return;
    const ch = supabase.channel(`x-${Math.random()}`);
    for (const w of list) ch.on("postgres_changes", { event: "*", schema: "public", table: w.table, filter: w.filter }, () => refresh());
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [key, refresh]);

  return { data, error, refresh, refreshing, pull };
}

/** Throws on a Supabase error so useLive shows its error state. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function loadMenu(restaurantId: string) {
  const [cats, items] = await Promise.all([
    supabase.from("categories").select("id, name, sort").eq("restaurant_id", restaurantId).order("sort"),
    supabase.from("menu_items").select("id, name, description, price, photo_url, is_available, category_id, sort").eq("restaurant_id", restaurantId).order("sort"),
  ]);
  return { categories: must(cats) as Category[], items: must(items) as MenuItem[] };
}

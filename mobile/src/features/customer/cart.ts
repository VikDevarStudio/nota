import { useSyncExternalStore } from "react";

// Mirrors nota/lib/cart.ts. One cart at a time, persisted in localStorage (expo-sqlite polyfill).
// Prices are display-only: the server recomputes everything in create_order().
export type CartRestaurant = { id: string; slug: string; name: string };
export type CartLine = { menuItemId: string; name: string; price: number; qty: number; photo?: string | null };
export type Cart = {
  restaurant: CartRestaurant;
  lines: Record<string, CartLine>;
  type: "dine_in" | "bawa_pulang";
  tableId: string | null;
  tableNumber: number | null;
  note: string;
  keepEmpty?: boolean; // keep an emptied cart so Keranjang can show the empty state
};

const KEY = "nota.cart.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Cart | null } = { raw: null, value: null };

function read(): Cart | null {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let value: Cart | null = null;
    try {
      value = raw ? (JSON.parse(raw) as Cart) : null;
    } catch {}
    cache = { raw, value };
  }
  return cache.value;
}

function write(next: Cart | null) {
  if (next && Object.keys(next.lines).length === 0 && !next.keepEmpty) next = null;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

const emptyCart = (r: CartRestaurant): Cart => ({ restaurant: r, lines: {}, type: "dine_in", tableId: null, tableNumber: null, note: "" });

export const cartActions = {
  /** "conflict" when the cart belongs to another restaurant (ask, then call replaceWith). */
  add(r: CartRestaurant, item: Omit<CartLine, "qty">): "ok" | "conflict" {
    const cur = read();
    if (cur && cur.restaurant.id !== r.id && Object.keys(cur.lines).length > 0) return "conflict";
    const cart = cur && cur.restaurant.id === r.id ? cur : emptyCart(r);
    const prev = cart.lines[item.menuItemId]?.qty ?? 0;
    write({ ...cart, lines: { ...cart.lines, [item.menuItemId]: { ...item, qty: Math.min(99, prev + 1) } } });
    return "ok";
  },
  replaceWith(r: CartRestaurant, item: Omit<CartLine, "qty">) {
    write({ ...emptyCart(r), lines: { [item.menuItemId]: { ...item, qty: 1 } } });
  },
  setQty(menuItemId: string, qty: number) {
    const cart = read();
    if (!cart?.lines[menuItemId]) return;
    const lines = { ...cart.lines };
    if (qty <= 0) delete lines[menuItemId];
    else lines[menuItemId] = { ...lines[menuItemId], qty: Math.min(99, qty) };
    write({ ...cart, lines, keepEmpty: true });
  },
  setType(type: Cart["type"]) {
    const cart = read();
    if (cart) write({ ...cart, type, ...(type === "bawa_pulang" ? { tableId: null, tableNumber: null } : {}) });
  },
  setTable(tableId: string, tableNumber: number) {
    const cart = read();
    if (cart) write({ ...cart, tableId, tableNumber, type: "dine_in" });
  },
  setNote(note: string) {
    const cart = read();
    if (cart) write({ ...cart, note: note.slice(0, 200) });
  },
  clear: () => write(null),
};

export const useCart = () => useSyncExternalStore(subscribe, read, read);
export const cartCount = (c: Cart | null) => (c ? Object.values(c.lines).reduce((n, l) => n + l.qty, 0) : 0);
export const cartTotal = (c: Cart | null) => (c ? Object.values(c.lines).reduce((s, l) => s + l.price * l.qty, 0) : 0);

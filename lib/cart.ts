"use client";

import { useSyncExternalStore } from "react";
import { cartCount, cartTotal, type Cart, type CartLine, type CartRestaurant } from "./cart-core";

export type { Cart, CartLine, CartRestaurant };
export { cartCount, cartTotal };

// One cart at a time, persisted in localStorage (FR-08). Prices here are display-only:
// the server recomputes everything in create_order().
const KEY = "nota.cart.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Cart | null } = { raw: null, value: null };

function read(): Cart | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let value: Cart | null = null;
    try {
      value = raw ? (JSON.parse(raw) as Cart) : null;
    } catch {
      value = null;
    }
    cache = { raw, value };
  }
  return cache.value;
}

function write(next: Cart | null) {
  if (next && Object.keys(next.lines).length === 0 && !next.keepEmpty) next = null;
  if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
  else window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function emptyCart(r: CartRestaurant): Cart {
  return { restaurant: r, lines: {}, type: "dine_in", tableId: null, tableNumber: null, note: "", pickupAt: null };
}

export const cartActions = {
  /** Returns "conflict" when the cart belongs to another restaurant (ask the user, then call replaceWith). */
  add(r: CartRestaurant, item: Omit<CartLine, "qty">, qty = 1): "ok" | "conflict" {
    const cur = read();
    if (cur && cur.restaurant.id !== r.id && Object.keys(cur.lines).length > 0) return "conflict";
    const cart = cur && cur.restaurant.id === r.id ? cur : emptyCart(r);
    const prev = cart.lines[item.menuItemId]?.qty ?? 0;
    write({ ...cart, lines: { ...cart.lines, [item.menuItemId]: { ...item, qty: Math.min(99, prev + qty) } } });
    return "ok";
  },
  replaceWith(r: CartRestaurant, item: Omit<CartLine, "qty">, qty = 1) {
    write({ ...emptyCart(r), lines: { [item.menuItemId]: { ...item, qty } } });
  },
  setQty(menuItemId: string, qty: number) {
    const cart = read();
    if (!cart || !cart.lines[menuItemId]) return;
    const lines = { ...cart.lines };
    if (qty <= 0) delete lines[menuItemId];
    else lines[menuItemId] = { ...lines[menuItemId], qty: Math.min(99, qty) };
    write({ ...cart, lines, keepEmpty: true });
  },
  setType(type: Cart["type"]) {
    const cart = read();
    if (cart) write({ ...cart, type, ...(type === "bawa_pulang" ? { tableId: null, tableNumber: null } : { pickupAt: null }) });
  },
  setTable(tableId: string | null, tableNumber: number | null) {
    const cart = read();
    if (cart) write({ ...cart, tableId, tableNumber, type: "dine_in" });
  },
  setNote(note: string) {
    const cart = read();
    if (cart) write({ ...cart, note: note.slice(0, 200) });
  },
  setPickupAt(pickupAt: string | null) {
    const cart = read();
    if (cart) write({ ...cart, pickupAt });
  },
  clear() {
    write(null);
  },
};

/** Current cart (null on the server and when empty). */
export function useCart(): Cart | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

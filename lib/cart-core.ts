// Pure cart types/helpers (shared by client store, server action and tests).
export type CartRestaurant = { id: string; slug: string; name: string };
export type CartLine = { menuItemId: string; name: string; price: number; qty: number; photo?: string | null };
export type Cart = {
  restaurant: CartRestaurant;
  lines: Record<string, CartLine>;
  type: "dine_in" | "bawa_pulang";
  tableId: string | null;
  tableNumber: number | null;
  note: string;
  pickupAt: string | null; // Sprint 4: pre-order bawa pulang
  keepEmpty?: boolean; // keep an emptied cart so Keranjang can show the empty state
};

export function cartCount(cart: Cart | null): number {
  if (!cart) return 0;
  return Object.values(cart.lines).reduce((n, l) => n + l.qty, 0);
}

export function cartTotal(cart: Cart | null): number {
  if (!cart) return 0;
  return Object.values(cart.lines).reduce((sum, l) => sum + l.price * l.qty, 0);
}

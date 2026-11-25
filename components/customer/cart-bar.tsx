"use client";

import Link from "next/link";
import { cartCount, cartTotal, useCart } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";

/** Sticky bottom bar on restaurant detail: only when the cart belongs to this restaurant. */
export function CartBar({ restaurantId }: { restaurantId: string }) {
  const cart = useCart();
  const count = cartCount(cart);
  if (!cart || cart.restaurant.id !== restaurantId || count === 0) return null;
  return (
    <div className="shrink-0 px-4 pt-2 pb-4">
      <Link
        href="/keranjang"
        className="press flex h-14 items-center justify-between gap-3 rounded-full bg-ink px-5 text-white shadow-l3 hover:bg-ink-hover"
      >
        <span className="font-sans text-body font-semibold tabular">Lihat keranjang · {count} item</span>
        <span className="num text-body">{formatRupiah(cartTotal(cart))}</span>
      </Link>
    </div>
  );
}

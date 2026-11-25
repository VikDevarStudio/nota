"use client";

import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { Button, Dialog, Stepper } from "@/components/ui";
import { cartActions, useCart } from "@/lib/cart";

type Props = {
  restaurant: { id: string; slug: string; name: string };
  item: { id: string; name: string; price: number; photo: string | null };
  closed: boolean;
};

/** Add to cart, or a stepper once the item is in the cart. Asks before replacing another restaurant's cart. */
export function AddButton({ restaurant, item, closed }: Props) {
  const cart = useCart();
  const [conflict, setConflict] = useState(false);
  const line = { menuItemId: item.id, name: item.name, price: item.price, photo: item.photo };
  const qty = cart && cart.restaurant.id === restaurant.id ? (cart.lines[item.id]?.qty ?? 0) : 0;

  if (closed) {
    return (
      <span
        role="img"
        aria-label={`Tambah ${item.name} (restoran tutup)`}
        className="inline-flex size-11 items-center justify-center rounded-full bg-sheet text-line-ui"
      >
        <Plus size={24} />
      </span>
    );
  }

  if (qty > 0) {
    return <Stepper value={qty} label={`Jumlah ${item.name}`} onChange={(v) => cartActions.setQty(item.id, v)} />;
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Tambah ${item.name}`}
        onClick={() => {
          if (cartActions.add(restaurant, line) === "conflict") setConflict(true);
        }}
        className="press inline-flex size-11 items-center justify-center rounded-full bg-ink text-white"
      >
        <Plus size={24} />
      </button>
      <Dialog
        open={conflict}
        onOpenChange={setConflict}
        title="Ganti keranjang?"
        actions={
          <>
            <Button
              variant="dark"
              fullWidth
              onClick={() => {
                cartActions.replaceWith(restaurant, line);
                setConflict(false);
              }}
            >
              Ganti keranjang
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setConflict(false)}>
              Kembali
            </Button>
          </>
        }
      >
        Keranjangmu berisi pesanan dari restoran lain. Mulai keranjang baru dari {restaurant.name}?
      </Dialog>
    </>
  );
}

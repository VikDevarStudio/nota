"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Loading } from "@/components/customer/loading";
import { Screen } from "@/components/customer/screen";
import { useHydrated } from "@/components/customer/use-hydrated";
import { Button, Field, PickerSheet, Stepper, TearLine, TicketCard, TopBar } from "@/components/ui";
import { cartActions, cartTotal, useCart } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { placeOrder } from "./actions";

type TableRow = { id: string; number: number; capacity: number; active: boolean };

function useTables(restaurantId: string | undefined) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<{ restaurantId: string; tables: TableRow[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!restaurantId) return;
    let cancelled = false;
    supabase
      .from("tables")
      .select("id, number, capacity, active")
      .eq("restaurant_id", restaurantId)
      .order("number")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setFailed(true);
        else setState({ restaurantId, tables: data ?? [] });
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, restaurantId]);
  return { tables: state && state.restaurantId === restaurantId ? state.tables : null, failed };
}

export function KeranjangView() {
  const router = useRouter();
  const hydrated = useHydrated();
  const cart = useCart();
  const { tables, failed } = useTables(cart?.restaurant.id);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  if (!hydrated || leaving) return <Screen><Loading /></Screen>;

  const lines = cart ? Object.values(cart.lines) : [];
  if (!cart || lines.length === 0) {
    const back = cart ? `/r/${cart.restaurant.slug}` : "/jelajah";
    return (
      <Screen>
        <TopBar title="Keranjang" backHref={back} />
        <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-4 pb-16 text-center">
          <h2 className="font-display text-section font-bold">Keranjangmu masih kosong</h2>
          <p className="text-body text-ink-2">Pilih menu dulu, nanti muncul di sini.</p>
          <Button href={back}>{cart ? `Kembali ke ${cart.restaurant.name}` : "Jelajahi restoran"}</Button>
        </main>
      </Screen>
    );
  }

  const tableOk = cart.type === "bawa_pulang" || Boolean(tables?.find((t) => t.id === cart.tableId && t.active));
  const canSubmit = tableOk && !pending;

  function submit() {
    if (!cart || !canSubmit) return;
    setError(null);
    start(async () => {
      const res = await placeOrder({
        restaurantId: cart.restaurant.id,
        type: cart.type,
        tableId: cart.type === "dine_in" ? cart.tableId : null,
        note: cart.note,
        items: Object.values(cart.lines).map((l) => ({ menuItemId: l.menuItemId, qty: l.qty })),
      }).catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Cek internet lalu coba lagi.", needLogin: false, needProfile: false }));
      if (res.ok) {
        setLeaving(true);
        cartActions.clear();
        router.push(`/pesanan/${res.orderId}`);
      } else if (res.needProfile) {
        router.push("/lengkapi-profil?next=/keranjang");
      } else if (res.needLogin) {
        router.push("/masuk?next=/keranjang");
      } else {
        setError(res.error);
      }
    });
  }

  const seg = "press h-11 flex-1 rounded-full font-sans text-body font-semibold";
  return (
    <Screen>
      <TopBar title="Keranjang" backHref={`/r/${cart.restaurant.slug}`} />
      <main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 pt-2 pb-6">
        <p className="font-display text-sub font-semibold">{cart.restaurant.name}</p>

        <div role="group" aria-label="Cara makan" className="flex rounded-full bg-sheet p-1">
          <button type="button" aria-pressed={cart.type === "dine_in"} onClick={() => cartActions.setType("dine_in")} className={`${seg} ${cart.type === "dine_in" ? "bg-ink text-white" : "text-ink-2"}`}>
            Dine-in
          </button>
          <button type="button" aria-pressed={cart.type === "bawa_pulang"} onClick={() => cartActions.setType("bawa_pulang")} className={`${seg} ${cart.type === "bawa_pulang" ? "bg-ink text-white" : "text-ink-2"}`}>
            Bawa pulang
          </button>
        </div>

        {cart.type === "dine_in" && (
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-section font-bold">Nomor meja</h2>
            {failed && <p className="text-small text-err-tx">Daftar meja gagal dimuat. Muat ulang halaman.</p>}
            {!failed && tables === null && <p className="text-small text-ink-2">Memuat meja...</p>}
            {tables && tables.length === 0 && <p className="text-small text-ink-2">Restoran ini belum menambahkan meja.</p>}
            {tables && tables.length > 0 && (
              <PickerSheet
                label="Pilih meja"
                placeholder="Pilih nomor meja"
                mono
                value={cart.tableId}
                onChange={(id) => {
                  const t = tables.find((x) => x.id === id);
                  if (t) cartActions.setTable(t.id, t.number);
                }}
                groups={[{ options: tables.map((t) => ({ value: t.id, label: `Meja ${t.number}`, hint: t.active ? `${t.capacity} orang` : "Tidak tersedia", disabled: !t.active })) }]}
              />
            )}
          </section>
        )}

        <TicketCard bodyClassName="p-0">
          <ul className="flex flex-col gap-4 p-4">
            {lines.map((l) => (
              <li key={l.menuItemId} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-display text-sub font-semibold">{l.name}</span>
                  <span className="num text-small text-ink-2">{formatRupiah(l.price * l.qty)}</span>
                </div>
                <Stepper value={l.qty} label={`Jumlah ${l.name}`} onChange={(v) => cartActions.setQty(l.menuItemId, v)} />
              </li>
            ))}
          </ul>
          <TearLine />
          <div className="flex items-center justify-between p-4">
            <span className="font-sans text-body font-semibold">Total</span>
            <span className="num text-section">{formatRupiah(cartTotal(cart))}</span>
          </div>
        </TicketCard>

        <Field
          label="Catatan untuk dapur"
          maxLength={200}
          value={cart.note}
          onChange={(e) => cartActions.setNote(e.target.value)}
          placeholder="Contoh: tanpa sambal"
        />
      </main>
      <footer className="flex shrink-0 flex-col gap-2 bg-white px-4 pt-3 pb-4 shadow-nav">
        {error && (
          <p role="alert" className="text-small text-err-tx">
            {error}
          </p>
        )}
        {cart.type === "dine_in" && !tableOk && <p className="text-small text-ink-2">Pilih nomor meja dulu.</p>}
        <p className="text-small text-ink-2">Pembayaran dipilih setelah pesanan dibuat</p>
        <Button fullWidth disabled={!canSubmit} onClick={submit}>
          {pending ? "Memesan..." : "Pesan sekarang"}
        </Button>
      </footer>
    </Screen>
  );
}

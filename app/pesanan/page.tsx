import type { Metadata } from "next";
import { Suspense } from "react";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Loading } from "@/components/customer/loading";
import { StatusMark } from "@/components/customer/order-status";
import { Button, Stamp, TicketCard } from "@/components/ui";
import { listMyOrders, payState } from "@/lib/data/orders";
import { formatJam, formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Pesanan" };

async function Orders() {
  const orders = await listMyOrders();
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-body text-ink-2">Belum ada pesanan.</p>
        <Button href="/jelajah">Jelajahi restoran</Button>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {orders.map((o) => (
        <li key={o.id}>
          <TicketCard href={`/pesanan/${o.id}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 truncate font-display text-sub font-semibold">{o.restaurant?.name}</span>
              <div className="flex shrink-0 items-center gap-2">
                {o.status !== "dibatalkan" &&
                  (payState(o) === "lunas" ? <Stamp tone="ok">Lunas</Stamp> : <Stamp tone="error">Belum bayar</Stamp>)}
                <StatusMark status={o.status} />
              </div>
            </div>
            <p className="mt-1 text-small text-ink-2 tabular">
              {o.type === "dine_in" && o.table ? (
                <>
                  Dine-in · Meja <span className="num">{o.table.number}</span>
                </>
              ) : (
                "Bawa pulang"
              )}{" "}
              · {formatJam(o.created_at)}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="num text-body">{o.code}</span>
              <span className="num text-body">{formatRupiah(o.total)}</span>
            </div>
          </TicketCard>
        </li>
      ))}
    </ul>
  );
}

export default function PesananPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="font-display text-title font-bold">Pesanan</h1>
      {/* RLS limits events to rows this user can see. */}
      <RealtimeRefresh channel="my-orders" watch={[{ table: "orders" }, { table: "payments" }]} />
      <Suspense fallback={<Loading />}>
        <Orders />
      </Suspense>
      <form action="/auth/keluar" method="post" className="mt-4">
        <Button type="submit" variant="secondary" size="compact">
          Keluar
        </Button>
      </form>
    </main>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CancelReservation } from "@/components/customer/cancel-reservation";
import { DepositPay } from "@/components/customer/deposit-pay";
import { Loading } from "@/components/customer/loading";
import { methodLabel, type PayMethod } from "@/components/customer/pay-method";
import { reservationLine } from "@/components/customer/reservation-format";
import { ReservationMark } from "@/components/customer/reservation-status";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Stamp, TableBadge, TearLine, TicketCard, TopBar } from "@/components/ui";
import { getRestaurantBySlug } from "@/lib/data/catalog";
import { depositDeadline, depositPaid, getReservation } from "@/lib/data/reservations";
import { formatJam, formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Reservasi" };

async function Detail({ params, searchParams }: Pick<PageProps<"/reservasi/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  const r = await getReservation(id);
  if (!r) notFound();
  const paid = depositPaid(r);
  const active = r.status === "menunggu" || r.status === "dikonfirmasi";
  const paidPayment = r.payments.find((p) => p.status === "lunas");

  let methods: PayMethod[] = [];
  if (active && !paid && r.restaurant) {
    const pay = (await getRestaurantBySlug(r.restaurant.slug))?.payment;
    methods = pay?.online_enabled ? (["qris", "transfer", "ewallet"] as const).filter((m) => pay[m]) : [];
  }
  const returned = typeof sp.order_id === "string" || typeof sp.transaction_status === "string";

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-6">
      <RealtimeRefresh
        channel={`reservation-${r.id}`}
        watch={[
          { table: "reservations", filter: `id=eq.${r.id}` },
          { table: "payments", filter: `reservation_id=eq.${r.id}` },
        ]}
      />
      <TicketCard bodyClassName="p-0">
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-3">
            {r.table ? <TableBadge number={r.table.number} size="lg" /> : <span />}
            <ReservationMark status={r.status} />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="num text-section">{r.code}</span>
            <span className="font-display text-sub font-semibold">{r.restaurant?.name}</span>
            <span className="text-small text-ink-2 tabular">{reservationLine(r)}</span>
            {r.note && <span className="text-small text-ink-2">Catatan: {r.note}</span>}
          </div>
        </div>
        <TearLine />
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <span className="font-sans text-body font-semibold">Deposit</span>
            <span className="num text-section">{formatRupiah(r.deposit)}</span>
          </div>
          {paid ? (
            <div className="flex flex-col items-start gap-1.5">
              <Stamp tone="ok">Lunas</Stamp>
              <p className="text-small text-ink-2 tabular">
                Dibayar lewat {methodLabel(paidPayment?.method)}
                {paidPayment?.paid_at ? ` · ${formatJam(paidPayment.paid_at)}` : ""}. Dipotong dari tagihan di restoran.
              </p>
            </div>
          ) : (
            active && (
              <div className="flex flex-col items-start gap-1.5">
                <Stamp tone="error">Belum bayar</Stamp>
                <p className="text-small text-ink-2 tabular">
                  Bayar sebelum <span className="font-semibold text-ink">{formatJam(depositDeadline(r.created_at))}</span>, lewat dari itu reservasi batal otomatis.
                </p>
              </div>
            )
          )}
        </div>
      </TicketCard>
      {active && !paid && <DepositPay reservationId={r.id} amount={r.deposit} methods={methods} returned={returned} />}
      {active && !paid && <CancelReservation id={r.id} code={r.code} />}
    </main>
  );
}

export default function ReservasiDetailPage({ params, searchParams }: PageProps<"/reservasi/[id]">) {
  return (
    <>
      <TopBar title="Reservasi" backHref="/reservasi" />
      <Suspense fallback={<Loading />}>
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

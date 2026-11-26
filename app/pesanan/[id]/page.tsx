import { DepositLine } from "@/components/order/deposit-line";
import { Check } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CancelOrder } from "@/components/customer/cancel-order";
import { Loading } from "@/components/customer/loading";
import { methodLabel } from "@/components/customer/pay-method";
import { StatusMark, type OrderStatusValue } from "@/components/customer/order-status";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { BawaPulangBadge, Button, Stamp, TableBadge, TearLine, TicketCard, TopBar } from "@/components/ui";
import { getOrder, payState } from "@/lib/data/orders";
import { formatJam, formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Status pesanan" };

const STEPS: { status: OrderStatusValue; label: string }[] = [
  { status: "baru", label: "Baru" },
  { status: "diproses", label: "Diproses" },
  { status: "siap", label: "Siap" },
  { status: "selesai", label: "Selesai" },
];

function StatusSteps({ status }: { status: OrderStatusValue }) {
  const current = STEPS.findIndex((s) => s.status === status);
  const finished = status === "selesai";
  return (
    <ol aria-label="Tahap pesanan" className="flex">
      {STEPS.map((s, i) => {
        const done = i < current || finished;
        const now = i === current && !finished;
        return (
          <li key={s.status} aria-current={now ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-1.5">
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className={`absolute top-3 left-1/2 h-0.5 w-full ${i < current || finished ? "bg-cobalt" : "bg-line"}`} />
            )}
            <span
              aria-hidden="true"
              className={`relative flex size-6 items-center justify-center rounded-full text-white ${
                done ? "bg-cobalt" : now ? "bg-cobalt shadow-[0_0_0_4px_var(--color-cobalt-lt)]" : "bg-line"
              }`}
            >
              {done && <Check size={14} weight="bold" />}
            </span>
            <span className={`text-caption ${now ? "font-semibold text-ink" : "font-medium text-ink-2"}`}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

async function OrderDetail({ params }: { params: PageProps<"/pesanan/[id]">["params"] }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  const cancelled = order.status === "dibatalkan";
  const paid = payState(order) === "lunas";
  const paidPayment = order.payments.find((p) => p.status === "lunas");
  const canPay = !paid && !cancelled && order.status !== "selesai";

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-6">
      <RealtimeRefresh
        channel={`order-${order.id}`}
        watch={[
          { table: "orders", filter: `id=eq.${order.id}` },
          { table: "payments", filter: `order_id=eq.${order.id}` },
        ]}
      />
      <TicketCard bodyClassName="p-0">
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-3">
            {order.type === "dine_in" && order.table ? <TableBadge number={order.table.number} size="lg" /> : <BawaPulangBadge />}
            <StatusMark status={order.status} />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="num text-section">{order.code}</span>
            <span className="font-display text-sub font-semibold">{order.restaurant?.name}</span>
            <span className="text-small text-ink-2 tabular">Dibuat {formatJam(order.created_at)}</span>
          </div>
          {!cancelled && <StatusSteps status={order.status} />}
        </div>
        <TearLine />
        <ul className="flex flex-col gap-2 p-4">
          {order.items.map((it) => (
            <li key={it.id} className="flex items-baseline justify-between gap-3">
              <span className="text-body tabular">
                {it.qty} × {it.name}
              </span>
              <span className="num shrink-0 text-body">{formatRupiah(it.subtotal ?? it.unit_price * it.qty)}</span>
            </li>
          ))}
          {order.note && <li className="pt-1 text-small text-ink-2">Catatan: {order.note}</li>}
        </ul>
        <TearLine />
        <div className="flex flex-col gap-3 p-4">
          <DepositLine discount={order.discount} />
          <div className="flex items-center justify-between">
            <span className="font-sans text-body font-semibold">Total</span>
            <span className="num text-section">{formatRupiah(order.total)}</span>
          </div>
          {paid ? (
            <div className="flex flex-col items-start gap-1.5">
              <Stamp tone="ok">Lunas</Stamp>
              <p className="text-small text-ink-2 tabular">
                Dibayar lewat {methodLabel(paidPayment?.method)}
                {paidPayment?.paid_at ? ` · ${formatJam(paidPayment.paid_at)}` : ""}
              </p>
            </div>
          ) : (
            !cancelled && <Stamp tone="error" className="self-start">Belum bayar</Stamp>
          )}
          {cancelled && (
            <div className="flex flex-col items-start gap-1.5">
              <Stamp tone="error">Dibatalkan</Stamp>
              {order.cancel_reason && <p className="text-small text-ink-2">Alasan: {order.cancel_reason}</p>}
            </div>
          )}
          {canPay && (
            <Button variant="dark" fullWidth href={`/bayar/${order.id}`}>
              Bayar sekarang
            </Button>
          )}
          {order.status === "baru" && payState(order) !== "lunas" && <CancelOrder orderId={order.id} code={order.code} />}
        </div>
      </TicketCard>
    </main>
  );
}

export default function PesananDetailPage({ params }: PageProps<"/pesanan/[id]">) {
  return (
    <>
      <TopBar title="Status pesanan" backHref="/pesanan" />
      <Suspense fallback={<Loading />}>
        <OrderDetail params={params} />
      </Suspense>
    </>
  );
}

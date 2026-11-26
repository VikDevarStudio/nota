import { DepositLine } from "@/components/order/deposit-line";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderActions } from "@/components/owner/order-actions";
import { METHOD_LABEL, OrderStatusMark, paidPayment } from "@/components/owner/order-marks";
import { BawaPulangBadge, Stamp, TableBadge, TearLine, TicketCard, TopBar } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { getOrder, payState, type OrderDetail } from "@/lib/data/orders";
import { customerLabel, formatJam, formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Detail pesanan" };

function stateLine(o: OrderDetail) {
  switch (o.status) {
    case "baru":
      return "Pesanan baru. Terima untuk mulai diproses.";
    case "diproses":
      return "Sedang diproses dapur.";
    case "siap":
      return "Siap diambil / diantar ke meja.";
    case "selesai":
      return "Selesai.";
    case "dibatalkan":
      return `Dibatalkan: ${o.cancel_reason ?? "tanpa alasan"}`;
  }
}

function PaymentLine({ order }: { order: OrderDetail }) {
  if (payState(order) === "lunas") {
    const p = paidPayment(order);
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="font-sans text-small font-medium text-ok tabular">
          {p ? `Dibayar lewat ${METHOD_LABEL[p.method]}${p.paid_at ? ` · ${formatJam(p.paid_at)}` : ""}` : "Sudah dibayar"}
        </p>
        <Stamp tone="ok">Lunas</Stamp>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="font-sans text-small font-medium text-ink-2">Menunggu pembayaran</p>
      <Stamp tone="error">Belum bayar</Stamp>
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/owner/pesanan/[id]">["params"] }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  const active = order.status === "baru" || order.status === "diproses" || order.status === "siap";

  return (
    <>
      <RealtimeRefresh
        channel={`owner-order-${order.id}`}
        watch={[
          { table: "orders", filter: `id=eq.${order.id}` },
          { table: "payments", filter: `order_id=eq.${order.id}` },
        ]}
      />
      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-6">
        <TicketCard bodyClassName="p-0">
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              {order.type === "dine_in" && order.table ? <TableBadge number={order.table.number} size="lg" /> : <BawaPulangBadge />}
              <OrderStatusMark status={order.status} />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="num text-section">{order.code}</span>
              <span className="font-sans text-small text-ink-2 tabular">
                {customerLabel(order.customer)} · Dibuat {formatJam(order.created_at)}
              </span>
            </div>
          </div>
          <TearLine />
          <ul className="flex flex-col gap-2 p-4">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-baseline justify-between gap-3">
                <span className="font-sans text-body tabular">
                  {it.qty} × {it.name}
                </span>
                <span className="num shrink-0 text-body">{formatRupiah(it.subtotal ?? it.unit_price * it.qty)}</span>
              </li>
            ))}
            {order.note && <li className="pt-1 font-sans text-small text-ink-2">Catatan: {order.note}</li>}
          </ul>
          <TearLine />
          <div className="flex flex-col gap-3 p-4">
            <DepositLine discount={order.discount} />
            <div className="flex items-center justify-between">
              <span className="font-sans text-body font-semibold">Total</span>
              <span className="num text-section">{formatRupiah(order.total)}</span>
            </div>
            {order.status !== "dibatalkan" && <PaymentLine order={order} />}
          </div>
        </TicketCard>
        <p className="font-sans text-small text-ink-2">{stateLine(order)}</p>
      </main>
      {active && <OrderActions orderId={order.id} status={order.status as "baru" | "diproses" | "siap"} unpaid={payState(order) !== "lunas"} />}
    </>
  );
}

export default function PesananDetailPage({ params }: PageProps<"/owner/pesanan/[id]">) {
  return (
    <>
      <TopBar title="Detail pesanan" backHref="/owner/pesanan" className="pt-2" />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center" role="status" aria-label="Memuat">
            <span className="size-8 animate-spin rounded-full border-4 border-line border-t-cobalt" />
          </div>
        }
      >
        <Detail params={params} />
      </Suspense>
    </>
  );
}

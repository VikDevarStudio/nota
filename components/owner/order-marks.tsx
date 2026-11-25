import type { Enums } from "@/lib/database.types";
import type { OrderDetail } from "@/lib/data/orders";
import { payState } from "@/lib/data/orders";
import { Pill, Stamp } from "@/components/ui";

export const METHOD_LABEL: Record<Enums<"payment_method">, string> = {
  qris: "QRIS",
  transfer: "Transfer bank",
  ewallet: "E-wallet",
};

/** Progress states are pills, terminal states are stamps (DESIGN.md §4). */
export function OrderStatusMark({ status }: { status: Enums<"order_status"> }) {
  switch (status) {
    case "baru":
      return <Pill kind="baru">Baru</Pill>;
    case "diproses":
      return <Pill kind="diproses">Diproses</Pill>;
    case "siap":
      return <Pill kind="buka">Siap</Pill>;
    case "selesai":
      return <Stamp tone="ok">Selesai</Stamp>;
    case "dibatalkan":
      return <Stamp tone="error">Dibatalkan</Stamp>;
  }
}

/** The payment that settled the order, if any. */
export function paidPayment(o: Pick<OrderDetail, "payments">) {
  return o.payments.filter((p) => p.status === "lunas").sort((a, b) => (b.paid_at ?? "").localeCompare(a.paid_at ?? ""))[0] ?? null;
}

/** LUNAS (+ method) or BELUM BAYAR stamp (FR-14). */
export function PayMark({ order }: { order: Pick<OrderDetail, "payments"> }) {
  if (payState(order) === "lunas") {
    const p = paidPayment(order);
    return (
      <span className="inline-flex items-center gap-1.5">
        <Stamp tone="ok">Lunas</Stamp>
        {p && <span className="font-sans text-small text-ink-2">{METHOD_LABEL[p.method]}</span>}
      </span>
    );
  }
  return <Stamp tone="error">Belum bayar</Stamp>;
}

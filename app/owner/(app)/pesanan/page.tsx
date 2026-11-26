import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FilterChips } from "@/components/owner/filter-chips";
import { OrderStatusMark, PayMark } from "@/components/owner/order-marks";
import { BawaPulangBadge, TableBadge } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { listRestaurantOrders, payState, type OrderDetail, type OwnerOrderFilter } from "@/lib/data/orders";
import { getMyRestaurant } from "@/lib/data/owner";
import { customerLabel, formatJam, formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Pesanan" };

const STATUS_CHIPS = [
  { key: "aktif", label: "Aktif" },
  { key: "baru", label: "Baru" },
  { key: "diproses", label: "Diproses" },
  { key: "siap", label: "Siap" },
  { key: "selesai", label: "Selesai" },
  { key: "dibatalkan", label: "Dibatalkan" },
  { key: "semua", label: "Semua" },
] as const;
const PAY_CHIPS = [
  { key: "semua", label: "Semua" },
  { key: "lunas", label: "Lunas" },
  { key: "belum", label: "Belum bayar" },
] as const;

type StatusKey = (typeof STATUS_CHIPS)[number]["key"];
type PayKey = (typeof PAY_CHIPS)[number]["key"];

function href(status: StatusKey, bayar: PayKey) {
  const q = new URLSearchParams();
  if (status !== "aktif") q.set("status", status);
  if (bayar !== "semua") q.set("bayar", bayar);
  const s = q.toString();
  return s ? `/owner/pesanan?${s}` : "/owner/pesanan";
}

const EMPTY: Record<StatusKey, string> = {
  aktif: "Belum ada pesanan aktif. Pesanan baru muncul di sini.",
  baru: "Tidak ada pesanan baru.",
  diproses: "Tidak ada pesanan yang sedang diproses.",
  siap: "Tidak ada pesanan yang siap.",
  selesai: "Belum ada pesanan selesai.",
  dibatalkan: "Tidak ada pesanan dibatalkan.",
  semua: "Belum ada pesanan.",
};

function summary(o: OrderDetail) {
  return o.items.map((i) => `${i.qty}× ${i.name}`).join(", ");
}

function OrderRow({ o }: { o: OrderDetail }) {
  const showPay = o.status !== "dibatalkan" || payState(o) === "lunas";
  return (
    <li>
      <Link href={`/owner/pesanan/${o.id}`} className="press flex min-h-14 items-start gap-3 px-4 py-3">
        <span className="shrink-0">{o.type === "dine_in" && o.table ? <TableBadge number={o.table.number} /> : <BawaPulangBadge />}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="num text-body">{o.code}</span>
            <span className="num shrink-0 text-body">{formatRupiah(o.total)}</span>
          </span>
          <span className="truncate font-sans text-small text-ink-2 tabular">
            {customerLabel(o.customer)} · {formatJam(o.created_at)}
          </span>
          <span className="truncate font-sans text-small text-ink">{summary(o)}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-2">
            <OrderStatusMark status={o.status} />
            {showPay && <PayMark order={o} />}
          </span>
        </span>
      </Link>
    </li>
  );
}

async function OrderList({ searchParams }: { searchParams: PageProps<"/owner/pesanan">["searchParams"] }) {
  const sp = await searchParams;
  const rawS = typeof sp.status === "string" ? sp.status : "";
  const rawB = typeof sp.bayar === "string" ? sp.bayar : "";
  const status = STATUS_CHIPS.find((c) => c.key === rawS)?.key ?? "aktif";
  const bayar = PAY_CHIPS.find((c) => c.key === rawB)?.key ?? "semua";

  const filter: OwnerOrderFilter = {};
  if (status !== "semua") filter.status = status;
  if (bayar !== "semua") filter.pay = bayar === "lunas" ? "lunas" : "belum_bayar";

  const [r, orders] = await Promise.all([getMyRestaurant(), listRestaurantOrders(filter)]);
  if (!r) redirect("/owner/setup");

  return (
    <div className="flex flex-col gap-3">
      <RealtimeRefresh
        channel="owner-orders"
        watch={[{ table: "orders", filter: `restaurant_id=eq.${r.id}` }, { table: "payments" }]}
      />
      <div className="flex flex-col gap-1">
        <FilterChips label="Filter status" options={STATUS_CHIPS.map((c) => ({ label: c.label, href: href(c.key, bayar), selected: c.key === status }))} />
        <FilterChips label="Filter pembayaran" options={PAY_CHIPS.map((c) => ({ label: c.label, href: href(status, c.key), selected: c.key === bayar }))} />
      </div>
      {orders.length === 0 ? (
        <div className="rounded-panel bg-white p-4 shadow-l1">
          <p className="font-sans text-body font-semibold">Tidak ada pesanan</p>
          <p className="font-sans text-small text-ink-2">{EMPTY[status]}</p>
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-panel bg-white shadow-l1">
          {orders.map((o) => (
            <OrderRow key={o.id} o={o} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function PesananPage({ searchParams }: PageProps<"/owner/pesanan">) {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="mb-3 font-display text-title font-bold">Pesanan</h1>
      <Suspense>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

import { Bell, CaretRight } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OpenToggle } from "@/components/owner/open-toggle";
import { SETUP_STEPS } from "@/components/owner/setup-header";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { IconButton, Panel } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getDashboard } from "@/lib/data/dashboard";
import { getMySubscription } from "@/lib/data/subscription";
import { formatRupiah } from "@/lib/format";
import { unreadCount } from "@/lib/data/notifications";
import { listRestaurantOrders } from "@/lib/data/orders";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Ringkasan" };

async function Summary() {
  const [user, r, unread, active, dash, sub] = await Promise.all([
    getCurrentUser(),
    getMyRestaurant(),
    unreadCount("owner"),
    listRestaurantOrders({ status: "aktif" }),
    getDashboard(),
    getMySubscription(),
  ]);
  if (!r) redirect("/owner/setup");
  const count = (s: string) => active.filter((o) => o.status === s).length;
  const baru = count("baru");
  const next = Math.min(r.setup_step + 1, 3);

  return (
    <div className="flex flex-col gap-4">
      <RealtimeRefresh channel="owner-summary" watch={[{ table: "orders", filter: `restaurant_id=eq.${r.id}` }]} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-small text-ink-2">Halo, {user?.fullName ?? user?.email}</p>
          <h1 className="font-display text-title font-bold">{r.name}</h1>
        </div>
        <IconButton href="/owner/notifikasi" aria-label={unread > 0 ? "Notifikasi, ada yang belum dibaca" : "Notifikasi"} className="relative">
          <Bell size={24} />
          {unread > 0 && <span aria-hidden="true" className="absolute top-2.5 right-2.5 size-2 rounded-full bg-cobalt ring-2 ring-white" />}
        </IconButton>
      </div>
      {sub && (sub.state === "berakhir" || sub.daysLeft <= 3) && (
        <Link href="/owner/langganan" className={`press flex items-center gap-3 rounded-panel p-4 ${sub.state === "berakhir" ? "bg-err-tint" : "bg-hl-tint"}`}>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-sans text-body font-semibold text-ink">{sub.state === "berakhir" ? "Langganan berakhir" : sub.state === "trial" ? "Masa coba hampir habis" : "Langganan hampir habis"}</span>
            <span className={`font-sans text-small ${sub.state === "berakhir" ? "text-err-tx" : "text-warn-tx"}`}>
              {sub.state === "berakhir" ? "Restoran tidak menerima pesanan. Perpanjang Rp 249.000." : `Sisa ${sub.daysLeft} hari. Perpanjang Rp 249.000 agar tetap menerima pesanan.`}
            </span>
          </span>
          <CaretRight size={20} className="shrink-0 text-ink-2" />
        </Link>
      )}
      {r.setup_step < 3 && (
        <Link href="/owner/setup" className="press flex items-center gap-3 rounded-panel bg-hl-tint p-4">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-sans text-body font-semibold text-ink">Lengkapi restoranmu</span>
            <span className="font-sans text-small text-warn-tx">
              Langkah {next} dari 3 · {SETUP_STEPS[next - 1]}
            </span>
          </span>
          <CaretRight size={20} className="shrink-0 text-warn-tx" />
        </Link>
      )}
      <Panel className="flex flex-col gap-3">
        <Link href="/owner/pesanan?status=baru" className="press flex min-h-14 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-badge bg-hl font-display text-section font-bold text-ink tabular">
            {baru}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-sans text-body font-semibold text-ink">Perlu tindakan</span>
            <span className="block font-sans text-small text-ink-2">{baru > 0 ? "Pesanan baru menunggu diterima" : "Tidak ada pesanan baru"}</span>
          </span>
          <CaretRight size={20} className="shrink-0 text-ink-2" />
        </Link>
        <div className="grid grid-cols-2 gap-3 border-t border-line pt-3">
          <Link href="/owner/pesanan?status=diproses" className="press flex min-h-11 items-center justify-between gap-2">
            <span className="font-sans text-small text-ink-2">Diproses</span>
            <span className="font-display text-section font-bold tabular">{count("diproses")}</span>
          </Link>
          <Link href="/owner/pesanan?status=siap" className="press flex min-h-11 items-center justify-between gap-2">
            <span className="font-sans text-small text-ink-2">Siap</span>
            <span className="font-display text-section font-bold tabular">{count("siap")}</span>
          </Link>
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-3">
        <Panel className="flex flex-col gap-1">
          <span className="font-sans text-small text-ink-2">Pesanan hari ini</span>
          <span className="font-display text-title font-bold tabular">{dash?.ordersToday ?? 0}</span>
        </Panel>
        <Panel className="flex flex-col gap-1">
          <span className="font-sans text-small text-ink-2">Omzet hari ini</span>
          <span className="num text-section font-semibold">{formatRupiah(dash?.revenueToday ?? 0)}</span>
        </Panel>
      </div>
      <Link href="/owner/reservasi" className="press flex min-h-14 items-center gap-3 rounded-panel bg-white p-4 shadow-l1">
        <span className="min-w-0 flex-1 font-sans text-body font-semibold text-ink">Reservasi hari ini</span>
        <span className="font-display text-section font-bold tabular">{dash?.reservationsToday ?? 0}</span>
        <CaretRight size={20} className="shrink-0 text-ink-2" />
      </Link>
      <Panel className="flex flex-col gap-3">
        <h2 className="font-display text-sub font-semibold">Menu terlaris hari ini</h2>
        {dash?.topItems.length ? (
          <ol className="flex flex-col gap-2">
            {dash.topItems.map((i) => (
              <li key={i.name} className="flex items-baseline justify-between gap-3 font-sans text-body">
                <span className="min-w-0 truncate">{i.name}</span>
                <span className="shrink-0 text-small text-ink-2 tabular">{i.qty} porsi</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="font-sans text-small text-ink-2">Belum ada pesanan hari ini</p>
        )}
      </Panel>
      <OpenToggle isOpen={r.is_open} />
    </div>
  );
}

export default function RingkasanPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <Suspense>
        <Summary />
      </Suspense>
    </main>
  );
}

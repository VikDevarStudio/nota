import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SubscriptionPay } from "@/components/owner/subscription-pay";
import { Panel, Pill, Stamp, TopBar } from "@/components/ui";
import { getMySubscription } from "@/lib/data/subscription";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Langganan" };

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
const STATUS: Record<string, string> = { lunas: "Lunas", belum_bayar: "Menunggu", gagal: "Gagal", kedaluwarsa: "Kedaluwarsa" };

async function Content({ searchParams }: Pick<PageProps<"/owner/langganan">, "searchParams">) {
  const [sub, sp] = await Promise.all([getMySubscription(), searchParams]);
  if (!sub) redirect("/owner/setup");
  const returned = typeof sp.order_id === "string" || typeof sp.transaction_status === "string";
  // Back from Midtrans while still "belum": stay here so the payment gets checked; otherwise pick a plan first.
  if (sub.state === "belum" && !returned) redirect("/owner/mulai");
  return (
    <div className="flex flex-col gap-4">
      <Panel className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-sub font-semibold">Nota untuk restoran</span>
          {sub.state === "belum" ? <Pill kind="menunggu">Belum aktif</Pill> : sub.state === "berakhir" ? <Stamp tone="error">Berakhir</Stamp> : sub.state === "trial" ? <Pill kind="baru">Masa coba</Pill> : <Stamp tone="ok">Aktif</Stamp>}
        </div>
        <p className="text-body text-ink-2">
          {sub.state === "belum"
            ? "Memeriksa pembayaranmu…"
            : sub.state === "berakhir"
            ? "Restoran tidak menerima pesanan dan reservasi baru sampai langganan diperpanjang."
            : `${sub.state === "trial" ? "Masa coba gratis" : "Aktif"} sampai ${fmtDate(sub.activeUntil!)} (${sub.daysLeft} hari lagi).`}
        </p>
        <p className="text-small text-ink-2">
          <span className="num text-ink">{formatRupiah(249000)}</span> per 30 hari, per outlet. Tanpa perpanjangan otomatis: kamu bayar sendiri tiap periode, dan
          membayar lebih awal tetap menambah 30 hari setelah masa aktif sekarang. Pelanggan tidak dikenai biaya apa pun.
        </p>
      </Panel>
      <SubscriptionPay returned={returned} />
      {sub.history.length > 0 && (
        <Panel className="flex flex-col gap-2">
          <h2 className="font-display text-sub font-semibold">Riwayat tagihan</h2>
          <ul className="flex flex-col divide-y divide-line">
            {sub.history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2 text-small">
                <span className="text-ink-2">{fmtDate(h.paid_at ?? h.created_at)}</span>
                <span className="num">{formatRupiah(h.amount)}</span>
                <span className="text-ink-2">{STATUS[h.status] ?? h.status}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <p className="text-caption text-ink-3">Mode uji: pembayaran berjalan di Midtrans sandbox, tidak ada uang sungguhan yang ditarik.</p>
    </div>
  );
}

export default function LanggananPage({ searchParams }: PageProps<"/owner/langganan">) {
  return (
    <>
      <TopBar title="Langganan" backHref="/owner/pengaturan" />
      <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-2 pb-6">
        <Suspense>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

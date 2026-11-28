import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { StartTrial } from "@/components/owner/start-trial";
import { SubscriptionPay } from "@/components/owner/subscription-pay";
import { RoleGate } from "@/components/role-gate";
import { Panel } from "@/components/ui";
import { getMySubscription } from "@/lib/data/subscription";

export const metadata: Metadata = { title: "Pilih paket" };

const PERKS = ["Pesan dari meja dan bawa pulang", "Reservasi dengan deposit", "Bayar online QRIS, VA, e-wallet", "Ringkasan omzet dan menu terlaris"];

async function Plans({ searchParams }: Pick<PageProps<"/owner/mulai">, "searchParams">) {
  const [sub, sp] = await Promise.all([getMySubscription(), searchParams]);
  if (!sub) redirect("/owner/setup");
  if (sub.state !== "belum" && !sp.order_id) redirect("/owner/ringkasan");
  return (
    <>
      <Panel className="flex flex-col gap-3">
        <span className="font-display text-sub font-semibold">Nota untuk restoran</span>
        <p>
          <span className="num text-section text-ink">Rp 249.000</span> <span className="text-small text-ink-2">/ outlet / 30 hari</span>
        </p>
        <ul className="ml-5 flex list-disc flex-col gap-1 text-small text-ink-2">
          {PERKS.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="text-small text-ink-2">Pelanggan tidak dikenai biaya apa pun. Tidak ada perpanjangan otomatis.</p>
      </Panel>
      <Panel className="flex flex-col gap-3">
        <span className="font-display text-sub font-semibold">Coba gratis 7 hari</span>
        <p className="text-small text-ink-2">
          Mulai sekarang tanpa bayar. Setelah 7 hari, bayar Rp 249.000 untuk 30 hari berikutnya agar restoran tetap menerima pesanan. Masa coba hanya bisa dipakai
          sekali.
        </p>
        <StartTrial />
      </Panel>
      <Panel className="flex flex-col gap-3">
        <span className="font-display text-sub font-semibold">Langsung berlangganan</span>
        <SubscriptionPay returned={typeof sp.order_id === "string"} />
      </Panel>
      <p className="text-caption text-ink-3">Mode uji: pembayaran berjalan di Midtrans sandbox, tidak ada uang sungguhan yang ditarik.</p>
    </>
  );
}

export default function MulaiPage({ searchParams }: PageProps<"/owner/mulai">) {
  return (
    <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-10 pb-8">
      <Brand owner />
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-title font-bold">Satu langkah lagi</h1>
        <p className="text-body text-ink-2">Pilih cara mulai agar restoranmu bisa menerima pesanan.</p>
      </div>
      <RoleGate role="owner">
        <Suspense>
          <Plans searchParams={searchParams} />
        </Suspense>
      </RoleGate>
    </main>
  );
}

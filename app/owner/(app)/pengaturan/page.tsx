import { CaretRight } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OpenToggle } from "@/components/owner/open-toggle";
import { AccountPanel } from "@/components/auth/account-panel";
import { requireRole } from "@/lib/auth";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Pengaturan" };

const rowCls = "flex min-h-14 items-center gap-3 rounded-panel bg-white px-4 py-3 shadow-l1";

async function Settings() {
  const [r, user] = await Promise.all([getMyRestaurant(), requireRole("owner")]);
  if (!r) redirect("/owner/setup");
  return (
    <div className="flex flex-col gap-3">
      <Link href="/owner/setup/profil?from=pengaturan" className={`press ${rowCls}`}>
        <span className="min-w-0 flex-1">
          <span className="block font-sans text-body font-semibold text-ink">Profil restoran</span>
          <span className="block truncate font-sans text-small text-ink-2">{r.name}</span>
        </span>
        <CaretRight size={20} className="shrink-0 text-ink-2" />
      </Link>
      <OpenToggle isOpen={r.is_open} />
      <Link href="/owner/langganan" className={`press ${rowCls}`}>
        <span className="min-w-0 flex-1">
          <span className="block font-sans text-body font-semibold text-ink">Langganan Nota</span>
          <span className="block truncate font-sans text-small text-ink-2">Rp 249.000 per 30 hari · masa aktif dan tagihan</span>
        </span>
        <CaretRight size={20} className="shrink-0 text-ink-2" />
      </Link>
      <Link href="/owner/pengaturan/pembayaran" className={`press ${rowCls}`}>
        <span className="min-w-0 flex-1">
          <span className="block font-sans text-body font-semibold text-ink">Metode pembayaran</span>
          <span className="block truncate font-sans text-small text-ink-2">QRIS, transfer bank, e-wallet</span>
        </span>
        <CaretRight size={20} className="shrink-0 text-ink-2" />
      </Link>
      <h2 className="pt-3 font-display text-sub font-semibold">Akun kamu</h2>
      <AccountPanel user={user} />
    </div>
  );
}

export default function PengaturanPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="mb-4 font-display text-title font-bold">Pengaturan</h1>
      <Suspense>
        <Settings />
      </Suspense>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MagicLinkForm } from "./magic-link-form";

export const metadata: Metadata = { title: "Masuk" };

export default function MasukPage() {
  return (
    <main className="flex flex-1 flex-col gap-8 px-4 pt-16 pb-8">
      <p className="font-display text-sub font-bold text-ink">Nota</p>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-hero font-bold">Masuk ke Nota</h1>
        <p className="text-lead text-ink-2">Pesan dari meja, reservasi, dan bayar tanpa antre di kasir.</p>
      </div>
      <Suspense>
        <MagicLinkForm />
      </Suspense>
      <Link href="/jelajah" className="press self-center py-3 text-body font-semibold text-cobalt">
        Jelajahi tanpa masuk
      </Link>
      <p className="mt-auto text-center text-small text-ink-3">
        Punya restoran?{" "}
        <Link href="/owner/daftar" className="font-semibold text-cobalt">
          Daftarkan di sini
        </Link>
      </p>
    </main>
  );
}

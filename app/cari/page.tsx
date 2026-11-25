import { ArrowLeft } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/customer/loading";
import { Screen } from "@/components/customer/screen";
import { IconButton, Pill, Stamp } from "@/components/ui";
import { searchCatalog } from "@/lib/data/catalog";
import { formatRupiah } from "@/lib/format";
import { SearchBox } from "./search-box";

export const metadata: Metadata = { title: "Cari" };

async function Results({ searchParams }: { searchParams: PageProps<"/cari">["searchParams"] }) {
  const { q: raw } = await searchParams;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  if (q.length < 2) {
    return <p className="text-body text-ink-2">Ketik minimal 2 huruf untuk mencari restoran atau menu.</p>;
  }
  const { restaurants, items } = await searchCatalog(q);
  if (restaurants.length === 0 && items.length === 0) {
    return <p className="text-body text-ink-2">Tidak ada hasil untuk &ldquo;{q}&rdquo;. Coba kata lain.</p>;
  }
  const row = "press flex min-h-14 items-center justify-between gap-3 rounded-panel bg-white px-4 py-3 shadow-l1";
  return (
    <div className="flex flex-col gap-6">
      {restaurants.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-section font-bold">Restoran</h2>
          <ul className="flex flex-col gap-2">
            {restaurants.map((r) => (
              <li key={r.id}>
                <Link href={`/r/${r.slug}`} className={row}>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-display text-sub font-semibold">{r.name}</span>
                    <span className="truncate text-small text-ink-2">{[r.cuisine, r.address].filter(Boolean).join(" · ")}</span>
                  </span>
                  {r.is_open ? <Pill kind="buka">Buka</Pill> : <Pill kind="menunggu">Tutup</Pill>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {items.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-section font-bold">Menu</h2>
          <ul className="flex flex-col gap-2">
            {items.map((m) => (
              <li key={m.id}>
                <Link href={`/r/${m.restaurant.slug}#item-${m.id}`} className={row}>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-display text-sub font-semibold">{m.name}</span>
                    <span className="truncate text-small text-ink-2">{m.restaurant.name}</span>
                  </span>
                  {m.is_available ? (
                    <span className="num shrink-0 text-body">{formatRupiah(m.price)}</span>
                  ) : (
                    <Stamp tone="error">Habis</Stamp>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function CariPage({ searchParams }: PageProps<"/cari">) {
  return (
    <Screen>
      <header className="flex shrink-0 items-center gap-3 px-4 py-2">
        <IconButton aria-label="Kembali" href="/jelajah">
          <ArrowLeft size={24} />
        </IconButton>
        <Suspense fallback={<div className="h-12 flex-1" />}>
          <SearchBox />
        </Suspense>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-6">
        <Suspense fallback={<Loading />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </main>
    </Screen>
  );
}

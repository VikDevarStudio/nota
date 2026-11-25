import { MagnifyingGlass } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { HoursLabel } from "@/components/customer/hours-label";
import { Pill, TabBar, TicketCard, customerTabs } from "@/components/ui";
import { listRestaurants } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Jelajah" };

// FR-07: restaurant list (cached public read); the search field hands off to /cari.
export default async function JelajahPage() {
  const restaurants = await listRestaurants();
  return (
    <>
      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
        <h1 className="font-display text-title font-bold">Jelajah</h1>
        <Link
          href="/cari"
          className="press flex h-12 items-center gap-3 rounded-panel border-[1.5px] border-line-ui bg-white px-4 font-sans text-lead text-ink-3"
        >
          <MagnifyingGlass size={24} aria-hidden="true" />
          Cari restoran atau menu
        </Link>
        {restaurants.length === 0 && (
          <p className="text-body text-ink-2">Belum ada restoran. Jalankan seed data dulu (npm run seed).</p>
        )}
        {restaurants.map((r) => (
          <TicketCard
            key={r.id}
            href={`/r/${r.slug}`}
            image={r.photo_url ? { src: r.photo_url, alt: r.name } : undefined}
            className={r.is_open ? undefined : "opacity-70"}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <h2 className="font-display text-sub font-semibold">{r.name}</h2>
                <p className="text-small text-ink-2">{[r.cuisine, r.address].filter(Boolean).join(" · ")}</p>
                <HoursLabel hours={r.opening_hours} isOpen={r.is_open} />
              </div>
              {r.is_open ? <Pill kind="buka">Buka</Pill> : <Pill kind="menunggu">Tutup</Pill>}
            </div>
          </TicketCard>
        ))}
      </main>
      <TabBar items={customerTabs} />
    </>
  );
}

import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Pill, TabBar, TicketCard, customerTabs } from "@/components/ui";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Jelajah" };

async function getRestaurants() {
  "use cache";
  cacheLife("minutes");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const { data, error } = await createPublicClient()
    .from("restaurants")
    .select("id, name, slug, cuisine, address, photo_url, is_open")
    .order("name");
  if (error) throw new Error(error.message);
  return data;
}

// FR-07 (first cut): restaurant list from the database. Search + detail come in Sprint 2.
export default async function JelajahPage() {
  const restaurants = await getRestaurants();
  return (
    <>
      <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
        <h1 className="font-display text-title font-bold">Jelajah</h1>
        {restaurants.length === 0 && (
          <p className="text-body text-ink-2">Belum ada restoran. Jalankan seed data dulu (npm run seed).</p>
        )}
        {restaurants.map((r) => (
          <TicketCard key={r.id} image={r.photo_url ? { src: r.photo_url, alt: r.name } : undefined}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-display text-sub font-semibold">{r.name}</h2>
                <p className="text-small text-ink-2">
                  {[r.cuisine, r.address].filter(Boolean).join(" · ")}
                </p>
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

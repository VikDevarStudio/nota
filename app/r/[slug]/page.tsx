import { ArrowLeft } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CartBar } from "@/components/customer/cart-bar";
import { HoursLabel } from "@/components/customer/hours-label";
import { Loading } from "@/components/customer/loading";
import { Screen } from "@/components/customer/screen";
import { Button, IconButton, Pill, Stamp } from "@/components/ui";
import { getRestaurantBySlug, type MenuItem, type RestaurantDetail } from "@/lib/data/catalog";
import { formatRupiah } from "@/lib/format";
import { AddButton } from "./add-button";
import { CategoryBar } from "./category-bar";

export const metadata: Metadata = { title: "Restoran" };

function MenuRow({ item, restaurant, closed }: { item: MenuItem; restaurant: RestaurantDetail; closed: boolean }) {
  const available = item.is_available;
  return (
    <li id={`item-${item.id}`} className="flex scroll-mt-16 gap-3 border-b border-line py-3 last:border-b-0">
      <div className={`relative size-[72px] shrink-0 overflow-hidden rounded-badge bg-sheet ${available ? "" : "opacity-60"}`}>
        {item.photo_url && <Image src={item.photo_url} alt="" fill sizes="72px" className="object-cover" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-display text-sub font-semibold ${available ? "text-ink" : "text-ink-3"}`}>{item.name}</h3>
          {!available && <Stamp tone="error">Habis</Stamp>}
        </div>
        {item.description && <p className="line-clamp-2 text-small text-ink-2">{item.description}</p>}
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className={`num text-body ${available ? "text-ink" : "text-ink-3"}`}>{formatRupiah(item.price)}</span>
          {available && (
            <AddButton
              restaurant={{ id: restaurant.id, slug: restaurant.slug, name: restaurant.name }}
              item={{ id: item.id, name: item.name, price: item.price, photo: item.photo_url }}
              closed={closed}
            />
          )}
        </div>
      </div>
    </li>
  );
}

async function Detail({ params }: { params: PageProps<"/r/[slug]">["params"] }) {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  if (!r) notFound();

  const closed = !r.is_open;
  const known = new Set(r.categories.map((c) => c.id));
  const sections = r.categories
    .map((c) => ({ id: c.id, name: c.name, items: r.items.filter((i) => i.category_id === c.id) }))
    .concat([{ id: "lainnya", name: "Lainnya", items: r.items.filter((i) => !i.category_id || !known.has(i.category_id)) }])
    .filter((s) => s.items.length > 0);

  return (
    <>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative aspect-[16/10] w-full bg-sheet">
          {r.photo_url && <Image src={r.photo_url} alt={r.name} fill priority sizes="390px" className="object-cover" />}
          <IconButton aria-label="Kembali" href="/jelajah" className="absolute top-3 left-4">
            <ArrowLeft size={24} />
          </IconButton>
        </div>
        <div className="flex flex-col gap-3 px-4 pt-4 pb-2">
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-display text-title font-bold">{r.name}</h1>
            {closed ? <Pill kind="menunggu">Tutup</Pill> : <Pill kind="buka">Buka</Pill>}
          </div>
          <p className="text-small text-ink-2">{[r.cuisine, r.address].filter(Boolean).join(" · ")}</p>
          <HoursLabel hours={r.opening_hours} isOpen={r.is_open} />
          {closed && (
            <p role="status" className="rounded-panel bg-hl-tint px-4 py-3 text-small font-semibold text-warn-tx">
              Restoran sedang tutup
            </p>
          )}
          <Button href={`/reservasi/baru?r=${r.slug}`} variant="secondary" size="compact" fullWidth>
            Reservasi meja
          </Button>
        </div>
        <CategoryBar categories={sections.map((s) => ({ id: s.id, name: s.name }))} />
        <div className="flex flex-col gap-6 px-4 pt-2 pb-6">
          {sections.length === 0 && <p className="text-body text-ink-2">Menu belum tersedia.</p>}
          {sections.map((s) => (
            <section key={s.id} id={`kat-${s.id}`} className="scroll-mt-16">
              <h2 className="font-display text-section font-bold">{s.name}</h2>
              <ul>
                {s.items.map((i) => (
                  <MenuRow key={i.id} item={i} restaurant={r} closed={closed} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
      <CartBar restaurantId={r.id} />
    </>
  );
}

export default function RestoranPage({ params }: PageProps<"/r/[slug]">) {
  return (
    <Screen>
      <Suspense fallback={<Loading />}>
        <Detail params={params} />
      </Suspense>
    </Screen>
  );
}

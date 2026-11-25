import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MenuRow } from "@/components/owner/menu-row";
import { Button, Panel } from "@/components/ui";
import type { MenuItem } from "@/lib/data/catalog";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Menu" };

function Section({ title, items }: { title: string; items: MenuItem[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-sub font-semibold text-ink">
        {title} <span className="font-sans text-small font-medium text-ink-2 tabular">{items.length}</span>
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-panel bg-white shadow-l1">
        {items.map((i) => (
          <MenuRow key={i.id} item={i} />
        ))}
      </ul>
    </section>
  );
}

async function MenuList() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup");
  const uncategorised = r.items.filter((i) => !r.categories.some((c) => c.id === i.category_id));
  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-2">
        <Button href="/owner/menu/kategori" variant="secondary" size="compact" className="px-4!">
          Kelola kategori
        </Button>
        <Button href="/owner/menu/item/baru" size="compact" className="px-4!">
          + Tambah menu
        </Button>
      </div>
      {r.items.length === 0 ? (
        <Panel className="flex flex-col items-start gap-2">
          <p className="font-sans text-body font-semibold">Belum ada menu</p>
          <p className="font-sans text-small text-ink-2">Tambahkan menu pertamamu supaya pelanggan bisa memesan.</p>
        </Panel>
      ) : (
        <>
          {r.categories.map((c) => {
            const items = r.items.filter((i) => i.category_id === c.id);
            return items.length > 0 ? <Section key={c.id} title={c.name} items={items} /> : null;
          })}
          {uncategorised.length > 0 && <Section title="Tanpa kategori" items={uncategorised} />}
        </>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="mb-4 font-display text-title font-bold">Menu</h1>
      <Suspense>
        <MenuList />
      </Suspense>
    </main>
  );
}

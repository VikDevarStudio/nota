import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CategoryAddForm } from "@/components/owner/category-add-form";
import { QuickItemForm } from "@/components/owner/quick-item-form";
import { SetupHeader } from "@/components/owner/setup-header";
import { Thumb } from "@/components/owner/thumb";
import { Button, Panel } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Setup menu" };

async function Content() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup/profil");
  return (
    <>
      <SetupHeader step={2} title="Menu restoran" />
      <div className="flex flex-col gap-4 pt-4">
        <Panel className="flex flex-col gap-3">
          <h2 className="font-display text-sub font-semibold">Kategori</h2>
          {r.categories.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {r.categories.map((c) => (
                <li key={c.id} className="rounded-full bg-sheet px-3 py-1.5 font-sans text-small font-medium text-ink">
                  {c.name}
                </li>
              ))}
            </ul>
          )}
          <CategoryAddForm />
        </Panel>

        <Panel className="flex flex-col gap-3">
          <h2 className="font-display text-sub font-semibold">Tambah menu</h2>
          <QuickItemForm categories={r.categories} />
        </Panel>

        {r.items.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="font-display text-sub font-semibold">Menu yang sudah ditambah ({r.items.length})</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-panel bg-white shadow-l1">
              {r.items.map((i) => (
                <li key={i.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
                  <Thumb url={i.photo_url} />
                  <div className="min-w-0">
                    <p className="truncate font-sans text-body font-medium">{i.name}</p>
                    <p className="num text-body">{formatRupiah(i.price)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex gap-2 pt-2">
          <Button href="/owner/setup/profil" variant="secondary" className="flex-1">
            Kembali
          </Button>
          <Button href="/owner/setup/meja" disabled={r.items.length === 0} className="flex-1">
            Lanjut
          </Button>
        </div>
      </div>
    </>
  );
}

export default function SetupMenuPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pb-8">
      <Suspense>
        <Content />
      </Suspense>
    </main>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CategoryAddForm } from "@/components/owner/category-add-form";
import { CategoryManager } from "@/components/owner/category-manager";
import { Panel, TopBar } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Kategori" };

async function Content() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup");
  const rows = r.categories.map((c) => ({ ...c, count: r.items.filter((i) => i.category_id === c.id).length }));
  return (
    <div className="flex flex-col gap-4 px-4 pt-2 pb-6">
      <CategoryManager categories={rows} />
      <Panel className="flex flex-col gap-3">
        <h2 className="font-display text-sub font-semibold">Tambah kategori</h2>
        <CategoryAddForm />
      </Panel>
    </div>
  );
}

export default function KategoriPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto">
      <TopBar title="Kategori" backHref="/owner/menu" className="pt-2" />
      <Suspense>
        <Content />
      </Suspense>
    </main>
  );
}

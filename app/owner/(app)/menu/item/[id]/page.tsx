import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ItemForm } from "@/components/owner/item-form";
import { TopBar } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Menu" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, r] = await Promise.all([params, getMyRestaurant()]);
  if (!r) redirect("/owner/setup");
  const item = id === "baru" ? undefined : r.items.find((i) => i.id === id);
  if (id !== "baru" && !item) notFound();
  return (
    <>
      <TopBar title={item ? "Ubah menu" : "Tambah menu"} backHref="/owner/menu" className="pt-2" />
      <div className="px-4 pt-2 pb-6">
        <ItemForm key={item?.id ?? "baru"} item={item} categories={r.categories} />
      </div>
    </>
  );
}

export default function MenuItemPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto">
      <Suspense>
        <Content params={params} />
      </Suspense>
    </main>
  );
}

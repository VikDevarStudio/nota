import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TableAddForm } from "@/components/owner/table-add-form";
import { TableRow } from "@/components/owner/table-row";
import { Panel } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Meja" };

async function TableList() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup");
  const nextNumber = r.tables.reduce((m, t) => Math.max(m, t.number), 0) + 1;
  return (
    <div className="flex flex-col gap-4">
      {r.tables.length === 0 ? (
        <Panel>
          <p className="font-sans text-body font-semibold">Belum ada meja</p>
          <p className="font-sans text-small text-ink-2">Tambahkan meja pertamamu di bawah.</p>
        </Panel>
      ) : (
        <ul className="flex flex-col gap-2">
          {r.tables.map((t) => (
            <TableRow key={t.id} table={t} />
          ))}
        </ul>
      )}
      <Panel className="flex flex-col gap-3">
        <h2 className="font-display text-sub font-semibold">Tambah meja</h2>
        <TableAddForm key={nextNumber} nextNumber={nextNumber} />
      </Panel>
    </div>
  );
}

export default function MejaPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-display text-title font-bold">Meja</h1>
        <Link href="/owner/reservasi" className="press inline-flex min-h-11 items-center rounded-full bg-sheet px-4 font-sans text-small font-semibold text-ink">
          Reservasi →
        </Link>
      </div>
      <Suspense>
        <TableList />
      </Suspense>
    </main>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FinishButton } from "@/components/owner/finish-button";
import { SetupHeader } from "@/components/owner/setup-header";
import { TableAddForm } from "@/components/owner/table-add-form";
import { TableRow } from "@/components/owner/table-row";
import { Button, Panel } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Setup meja" };

async function Content() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup/profil");
  const nextNumber = r.tables.reduce((m, t) => Math.max(m, t.number), 0) + 1;
  return (
    <>
      <SetupHeader step={3} title="Meja restoran" />
      <div className="flex flex-col gap-4 pt-4">
        <Panel className="flex flex-col gap-3">
          <h2 className="font-display text-sub font-semibold">Tambah meja</h2>
          <TableAddForm key={nextNumber} nextNumber={nextNumber} />
        </Panel>

        {r.tables.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="font-display text-sub font-semibold">Meja yang sudah ditambah ({r.tables.length})</h2>
            <ul className="flex flex-col gap-2">
              {r.tables.map((t) => (
                <TableRow key={t.id} table={t} />
              ))}
            </ul>
          </section>
        )}

        <div className="flex gap-2 pt-2">
          <Button href="/owner/setup/menu" variant="secondary" className="flex-1">
            Kembali
          </Button>
          <div className="flex-1">
            <FinishButton disabled={r.tables.length === 0} />
          </div>
        </div>
      </div>
    </>
  );
}

export default function SetupMejaPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pb-8">
      <Suspense>
        <Content />
      </Suspense>
    </main>
  );
}

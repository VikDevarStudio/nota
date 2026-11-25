"use client";

import { Trash } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteTable, updateTable } from "@/app/owner/actions";
import type { DiningTable } from "@/lib/data/catalog";
import { Button, Dialog, IconButton, TableBadge, Toggle } from "@/components/ui";
import { FormError } from "./form-error";
import { useOptimisticAction } from "./hooks";

function Setting({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className="font-sans text-body text-ink">{label}</span>
      <Toggle aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** One table: badge, capacity, Aktif / Bisa direservasi toggles, delete (FR-03). */
export function TableRow({ table }: { table: DiningTable }) {
  const router = useRouter();
  const active = useOptimisticAction(table.active, (v) => updateTable(table.id, { active: v }));
  const reservable = useOptimisticAction(table.reservable, (v) => updateTable(table.id, { reservable: v }));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [deleting, startDelete] = useTransition();

  function remove() {
    startDelete(async () => {
      const r = await deleteTable(table.id);
      setConfirmOpen(false);
      if (r.ok) router.refresh();
      else setError(r.error ?? "Gagal menghapus. Coba lagi.");
    });
  }

  return (
    <li className="flex flex-col gap-2 rounded-panel bg-white p-4 shadow-l1">
      <div className="flex items-center gap-3">
        <TableBadge number={table.number} />
        <div className="min-w-0 flex-1">
          <p className="font-sans text-body font-semibold text-ink">Kapasitas {table.capacity} orang</p>
          {!active.value && <p className="font-sans text-small text-ink-2">Tidak tersedia</p>}
        </div>
        <IconButton aria-label={`Hapus meja ${table.number}`} onClick={() => setConfirmOpen(true)} className="shadow-l1">
          <Trash size={24} />
        </IconButton>
      </div>
      <div className="divide-y divide-line border-t border-line">
        <Setting label="Aktif" checked={active.value} onChange={active.set} />
        <Setting label="Bisa direservasi" checked={reservable.value} onChange={reservable.set} />
      </div>
      <FormError message={active.error ?? reservable.error ?? error} />
      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Hapus meja ${table.number}?`}
        actions={
          <>
            <Button variant="destructive" fullWidth disabled={deleting} onClick={remove}>
              {deleting ? "Menghapus…" : "Hapus meja"}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setConfirmOpen(false)}>
              Kembali
            </Button>
          </>
        }
      >
        Meja ini dan kode QR-nya akan dihapus.
      </Dialog>
    </li>
  );
}

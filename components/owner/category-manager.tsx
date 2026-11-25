"use client";

import { PencilSimple, Trash } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCategory, renameCategory } from "@/app/owner/actions";
import type { Category } from "@/lib/data/catalog";
import { Button, Dialog, Field, IconButton } from "@/components/ui";
import { FormError } from "./form-error";

type Row = Category & { count: number };

function CategoryRow({ category, onDelete }: { category: Row; onDelete: (c: Row) => void }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string>();
  const [saving, startSave] = useTransition();

  function save() {
    startSave(async () => {
      const r = await renameCategory(category.id, name);
      if (r.ok) {
        setEditing(false);
        setError(undefined);
        router.refresh();
      } else setError(r.error ?? "Gagal menyimpan. Coba lagi.");
    });
  }

  if (editing) {
    return (
      <li className="flex flex-col gap-1.5 px-4 py-3">
        <div className="flex items-end gap-2">
          <Field label="Nama kategori" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="min-w-0 flex-1" />
          <Button size="compact" disabled={saving} onClick={save} className="shrink-0 px-5!">
            Simpan
          </Button>
        </div>
        <FormError message={error} />
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setName(category.name);
            setError(undefined);
          }}
          className="press self-start py-2 font-sans text-small font-semibold text-cobalt"
        >
          Batal
        </button>
      </li>
    );
  }
  return (
    <li className="flex min-h-14 items-center gap-2 px-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-sans text-body font-medium text-ink">{category.name}</p>
        <p className="font-sans text-small text-ink-2">{category.count} menu</p>
      </div>
      <IconButton aria-label={`Ubah nama ${category.name}`} className="shadow-l1" onClick={() => setEditing(true)}>
        <PencilSimple size={24} />
      </IconButton>
      <IconButton aria-label={`Hapus ${category.name}`} className="shadow-l1" onClick={() => onDelete(category)}>
        <Trash size={24} />
      </IconButton>
    </li>
  );
}

/** Category list with inline rename and delete-with-confirm. */
export function CategoryManager({ categories }: { categories: Row[] }) {
  const router = useRouter();
  const [target, setTarget] = useState<Row | null>(null);
  const [error, setError] = useState<string>();
  const [deleting, startDelete] = useTransition();

  function remove() {
    if (!target) return;
    startDelete(async () => {
      const r = await deleteCategory(target.id);
      setTarget(null);
      if (r.ok) router.refresh();
      else setError(r.error ?? "Gagal menghapus. Coba lagi.");
    });
  }

  return (
    <>
      {categories.length === 0 ? (
        <p className="rounded-panel bg-white p-4 font-sans text-body text-ink-2 shadow-l1">Belum ada kategori. Tambahkan di bawah.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-panel bg-white shadow-l1">
          {categories.map((c) => (
            <CategoryRow key={c.id} category={c} onDelete={setTarget} />
          ))}
        </ul>
      )}
      <FormError message={error} />
      <Dialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title="Hapus kategori?"
        actions={
          <>
            <Button variant="destructive" fullWidth disabled={deleting} onClick={remove}>
              {deleting ? "Menghapus…" : "Hapus kategori"}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setTarget(null)}>
              Kembali
            </Button>
          </>
        }
      >
        Menu di dalamnya jadi tanpa kategori.
      </Dialog>
    </>
  );
}

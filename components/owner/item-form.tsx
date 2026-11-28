"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMenuItem, saveMenuItem } from "@/app/owner/actions";
import type { Category, MenuItem } from "@/lib/data/catalog";
import { Button, Dialog, Field, Toggle, useFormComplete } from "@/components/ui";
import { FormError } from "./form-error";
import { useSubmit } from "./hooks";
import { PhotoPicker } from "./photo-picker";
import { PriceField } from "./price-field";
import { SelectField } from "./select-field";
import { inputCls, labelCls } from "./styles";

/** FR-02 / FR-04: add or edit a menu item (`item` undefined = new). */
export function ItemForm({ item, categories }: { item?: MenuItem; categories: Category[] }) {
  const router = useRouter();
  const [available, setAvailable] = useState(item?.is_available ?? true);
  const [desc, setDesc] = useState(item?.description ?? "");
  const [busy, setBusy] = useState(false);
  const { form, complete } = useFormComplete();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const [deleting, startDelete] = useTransition();
  const { state, pending, onSubmit } = useSubmit(saveMenuItem, () => router.push("/owner/menu"));

  function remove() {
    if (!item) return;
    startDelete(async () => {
      const r = await deleteMenuItem(item.id);
      if (r.ok) router.push("/owner/menu");
      else {
        setConfirmOpen(false);
        setDeleteError(r.error ?? "Gagal menghapus. Coba lagi.");
      }
    });
  }

  return (
    <>
      <form {...form} onSubmit={onSubmit} className="flex flex-col gap-4">
        {item && <input type="hidden" name="id" value={item.id} />}
        <PhotoPicker emptyLabel="+ Tambah foto menu" initialUrl={item?.photo_url} wide onBusyChange={setBusy} />
        <Field label="Nama menu" name="name" defaultValue={item?.name} required maxLength={80} />
        <PriceField defaultValue={item?.price} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="item-desc" className={labelCls}>
            Deskripsi (opsional)
          </label>
          <textarea
            id="item-desc"
            name="description"
            rows={3}
            maxLength={200}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className={`${inputCls} resize-none py-3`}
          />
          <p className="text-right font-sans text-caption text-ink-2 tabular">{desc.length}/200</p>
        </div>
        <SelectField label="Kategori" id="item-category" name="category_id" defaultValue={item?.category_id ?? ""}>
          <option value="">Tanpa kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>
        <Toggle
          label="Tersedia"
          helper={available ? "Pelanggan bisa memesan menu ini." : "Ditandai HABIS di menu pelanggan."}
          checked={available}
          onCheckedChange={setAvailable}
        />
        <input type="hidden" name="is_available" value={available ? "on" : "off"} />
        <FormError message={state.ok ? undefined : state.error} />
        <Button type="submit" fullWidth disabled={pending || busy || !complete}>
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </form>

      {item && (
        <div className="mt-3 flex flex-col gap-1.5">
          <FormError message={deleteError} />
          <Button variant="destructive" fullWidth onClick={() => setConfirmOpen(true)}>
            Hapus menu
          </Button>
        </div>
      )}
      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Hapus menu?"
        actions={
          <>
            <Button variant="destructive" fullWidth disabled={deleting} onClick={remove}>
              {deleting ? "Menghapus…" : "Hapus menu"}
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setConfirmOpen(false)}>
              Kembali
            </Button>
          </>
        }
      >
        {item?.name} akan dihapus dari menu. Ini tidak bisa dibatalkan.
      </Dialog>
    </>
  );
}

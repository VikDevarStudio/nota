"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { saveMenuItem } from "@/app/owner/actions";
import type { Category } from "@/lib/data/catalog";
import { Button, Field, useFormComplete } from "@/components/ui";
import { FormError } from "./form-error";
import { useSubmit } from "./hooks";
import { PhotoPicker } from "./photo-picker";
import { PriceField } from "./price-field";
import { SelectField } from "./select-field";

/** Setup step 2: add a menu item fast (nama, harga, kategori, foto optional). */
export function QuickItemForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { form, complete } = useFormComplete();
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const { state, pending, onSubmit } = useSubmit(saveMenuItem, () => {
    formRef.current?.reset();
    setResetKey((k) => k + 1);
    router.refresh();
  });
  return (
    <form
      key={resetKey}
      ref={(el) => {
        formRef.current = el;
        form.ref(el);
      }}
      onChange={form.onChange}
      onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Nama menu" name="name" required maxLength={80} placeholder="Contoh: Nasi goreng" />
      <PriceField />
      <SelectField label="Kategori" id="quick-category" name="category_id" defaultValue="">
        <option value="">Tanpa kategori</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <PhotoPicker label="Foto (opsional)" emptyLabel="+ Tambah foto menu" onBusyChange={setBusy} />
      <FormError message={state.ok ? undefined : state.error} />
      <Button type="submit" variant="dark" fullWidth disabled={pending || busy || !complete}>
        {pending ? "Menyimpan…" : "Tambah menu"}
      </Button>
    </form>
  );
}

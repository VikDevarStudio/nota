"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { addCategory } from "@/app/owner/actions";
import { Button, Field, useFormComplete } from "@/components/ui";
import { FormError } from "./form-error";
import { useSubmit } from "./hooks";

/** Inline "nama kategori + Tambah" (setup step 2 and Kelola kategori). */
export function CategoryAddForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { form, complete } = useFormComplete();
  const { state, pending, onSubmit } = useSubmit(addCategory, () => {
    formRef.current?.reset();
    router.refresh();
  });
  return (
    <form
      ref={(el) => {
        formRef.current = el;
        form.ref(el); // re-checks after reset() too
      }}
      onChange={form.onChange}
      onSubmit={onSubmit} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2">
        <Field label="Nama kategori" name="name" required maxLength={40} placeholder="Contoh: Minuman" className="min-w-0 flex-1" />
        <Button type="submit" variant="dark" size="compact" disabled={pending || !complete} className="shrink-0 px-5!">
          Tambah
        </Button>
      </div>
      <FormError message={state.ok ? undefined : state.error} />
    </form>
  );
}

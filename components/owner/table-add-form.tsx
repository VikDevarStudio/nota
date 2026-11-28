"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addTable } from "@/app/owner/actions";
import { Button, Field, Stepper, Toggle, useFormComplete } from "@/components/ui";
import { FormError } from "./form-error";
import { useSubmit } from "./hooks";
import { labelCls } from "./styles";

/** FR-03: add a table. Render with `key={nextNumber}` so defaults refresh after each add. */
export function TableAddForm({ nextNumber }: { nextNumber: number }) {
  const router = useRouter();
  const [capacity, setCapacity] = useState(4);
  const [reservable, setReservable] = useState(true);
  const { form, complete } = useFormComplete();
  const { state, pending, onSubmit } = useSubmit(addTable, () => router.refresh());
  return (
    <form {...form} onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Nomor meja" name="number" inputMode="numeric" pattern="[0-9]*" defaultValue={String(nextNumber)} required className="[&_input]:font-mono" />
      <div className="flex items-center justify-between gap-3">
        <span className={labelCls}>Kapasitas (orang)</span>
        <Stepper label="Kapasitas" value={capacity} onChange={setCapacity} min={1} max={50} />
      </div>
      <input type="hidden" name="capacity" value={capacity} />
      <Toggle
        label="Bisa direservasi"
        helper="Pelanggan bisa memesan meja ini di muka."
        checked={reservable}
        onCheckedChange={setReservable}
      />
      <input type="hidden" name="reservable" value={reservable ? "on" : "off"} />
      <FormError message={state.ok ? undefined : state.error} />
      <Button type="submit" variant="dark" fullWidth disabled={pending || !complete}>
        {pending ? "Menambah…" : "Tambah meja"}
      </Button>
    </form>
  );
}

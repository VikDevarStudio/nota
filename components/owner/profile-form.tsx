"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProfile } from "@/app/owner/actions";
import { Button, Chip, Field, useFormComplete } from "@/components/ui";
import { FormError } from "./form-error";
import { useSubmit } from "./hooks";
import { PhotoPicker } from "./photo-picker";

const DAYS = [
  ["mon", "Sen"],
  ["tue", "Sel"],
  ["wed", "Rab"],
  ["thu", "Kam"],
  ["fri", "Jum"],
  ["sat", "Sab"],
  ["sun", "Min"],
] as const;

export type ProfileDefaults = {
  name: string;
  address: string;
  cuisine: string;
  photoUrl: string | null;
  days: string[];
  open: string;
  close: string;
};

/** FR-01 / NFR-06 step 1. `returnTo` is where to go after saving. */
export function ProfileForm({ defaults, returnTo, submitLabel }: { defaults: ProfileDefaults; returnTo: string; submitLabel: string }) {
  const router = useRouter();
  const [days, setDays] = useState<string[]>(defaults.days);
  const [busy, setBusy] = useState(false);
  const { form, complete } = useFormComplete();
  const { state, pending, onSubmit } = useSubmit(saveProfile, () => router.push(returnTo));

  const toggleDay = (d: string) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <form {...form} onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Nama restoran" name="name" defaultValue={defaults.name} required maxLength={80} autoComplete="organization" />
      <Field label="Alamat" name="address" defaultValue={defaults.address} maxLength={160} autoComplete="street-address" />
      <Field label="Jenis masakan" name="cuisine" defaultValue={defaults.cuisine} maxLength={60} placeholder="Contoh: Masakan Padang" />
      <PhotoPicker label="Foto sampul (opsional)" emptyLabel="+ Tambah foto sampul" initialUrl={defaults.photoUrl} wide onBusyChange={setBusy} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 font-sans text-small font-medium text-ink-2">Hari buka</legend>
        <div className="flex gap-1.5">
          {DAYS.map(([key, label]) => (
            <Chip key={key} selected={days.includes(key)} onClick={() => toggleDay(key)} className="flex-1 px-0!">
              {label}
            </Chip>
          ))}
        </div>
        {DAYS.map(([key]) => days.includes(key) && <input key={key} type="hidden" name={`day_${key}`} value="on" />)}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Jam buka" type="time" name="open" defaultValue={defaults.open} required />
        <Field label="Jam tutup" type="time" name="close" defaultValue={defaults.close} required />
      </div>

      <FormError message={state.ok ? undefined : state.error} />
      <Button type="submit" fullWidth disabled={pending || busy || days.length === 0 || !complete}>
        {pending ? "Menyimpan…" : submitLabel}
      </Button>
    </form>
  );
}

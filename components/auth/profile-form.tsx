"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProfile } from "@/app/akun/actions";
import { Button, Field, useFormComplete } from "@/components/ui";

export function ProfileForm({
  initial,
  next,
  submitLabel = "Simpan",
  consent = false,
}: {
  initial: { fullName: string | null; username: string | null; phone: string | null };
  next?: string;
  submitLabel?: string;
  /** Sign-up step: show the (unticked) Terms/Privacy and age checkboxes. */
  consent?: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const { form, complete } = useFormComplete();
  return (
    <form
      {...form}
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setMsg(null);
        start(async () => {
          const r = await saveProfile({ fullName: f.fullName, username: f.username, phone: f.phone, next, consent: consent ? f.terms === "on" && f.age === "on" : undefined }).catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
          if (!r.ok) return setMsg({ ok: false, text: r.error });
          if (r.to) return router.replace(r.to);
          setMsg({ ok: true, text: "Profil tersimpan." });
          router.refresh();
        });
      }}
    >
      <Field label="Nama lengkap" name="fullName" autoComplete="name" defaultValue={initial.fullName ?? ""} maxLength={60} required />
      <Field
        label="Username"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        defaultValue={initial.username ?? ""}
        maxLength={20}
        placeholder="budi_santoso"
        helper="Ditampilkan ke restoran saat kamu pesan. Email tidak ditampilkan."
        required
      />
      <Field label="Nomor HP (opsional)" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={initial.phone ?? ""} placeholder="08123456789" />
      {consent && (
        <fieldset className="flex flex-col gap-3 text-small text-ink-2">
          <legend className="sr-only">Persetujuan</legend>
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" name="terms" required className="mt-0.5 size-5 shrink-0 accent-cobalt" />
            <span>
              Saya menyetujui{" "}
              <a href="/legal/syarat" target="_blank" className="text-cobalt underline">
                Syarat Layanan
              </a>{" "}
              dan{" "}
              <a href="/legal/privasi" target="_blank" className="text-cobalt underline">
                Kebijakan Privasi
              </a>
              .
            </span>
          </label>
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" name="age" required className="mt-0.5 size-5 shrink-0 accent-cobalt" />
            <span>Saya berusia 18 tahun ke atas, atau memakai Nota dengan izin orang tua/wali.</span>
          </label>
        </fieldset>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-small text-ok" : "text-small text-err-tx"}>
          {msg.text}
        </p>
      )}
      <Button type="submit" fullWidth disabled={pending || !complete}>
        {pending ? "Menyimpan…" : submitLabel}
      </Button>
    </form>
  );
}

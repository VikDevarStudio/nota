"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { EnvelopeSimple } from "@phosphor-icons/react";
import { Button, Field } from "@/components/ui";
import { sendMagicLink, type MagicLinkState } from "./actions";

const initial: MagicLinkState = { status: "idle" };

export function MagicLinkForm({ role = "customer" }: { role?: "customer" | "owner" }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const linkError = params.get("error");
  const [state, action, pending] = useActionState(sendMagicLink, initial);

  if (state.status === "sent") {
    return (
      <div className="flex flex-col items-start gap-3 rounded-ticket bg-surface p-5 shadow-l2" role="status">
        <EnvelopeSimple size={32} className="text-cobalt" aria-hidden />
        <h2 className="font-display text-section font-bold">Cek email kamu</h2>
        <p className="text-body text-ink-2">
          Tautan masuk sudah dikirim ke <span className="font-semibold text-ink">{state.email}</span>. Buka di perangkat ini.
          Kalau tidak ada di kotak masuk, cek folder Spam.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {role === "owner" && <Field label="Nama pemilik" name="fullName" autoComplete="name" placeholder="Tini Rahayu" required />}
      <Field
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="nama@email.com"
        defaultValue={state.email}
        required
        error={state.status === "error" ? state.message : linkError ? "Tautan sudah kedaluwarsa atau tidak valid. Minta tautan baru." : undefined}
        helper="Kami kirim tautan masuk sekali pakai, tanpa kata sandi."
      />
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="next" value={next} />
      <Button type="submit" fullWidth disabled={pending}>
        {pending ? "Mengirim…" : role === "owner" ? "Daftar dan kirim tautan" : "Kirim tautan masuk"}
      </Button>
    </form>
  );
}

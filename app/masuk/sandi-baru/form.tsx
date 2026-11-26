"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { setNewPassword } from "@/app/masuk/actions";
import { Button, Field } from "@/components/ui";

export function NewPasswordForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        setError(null);
        start(async () => {
          const r = await setNewPassword({ password, next }).catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
          if (r.ok) router.replace(r.to ?? "/");
          else setError(r.error);
        });
      }}
    >
      <Field label="Kata sandi baru" name="password" type="password" autoComplete="new-password" minLength={8} helper="Minimal 8 karakter." error={error ?? undefined} required autoFocus />
      <Button type="submit" fullWidth disabled={pending}>
        {pending ? "Menyimpan…" : "Simpan dan masuk"}
      </Button>
    </form>
  );
}

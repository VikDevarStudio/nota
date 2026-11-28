"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { setNewPassword } from "@/app/masuk/actions";
import { NewPasswordFields } from "@/components/auth/new-password-fields";
import { Button, useFormComplete } from "@/components/ui";

export function NewPasswordForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { form, complete } = useFormComplete();
  return (
    <form
      {...form}
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const password = String(f.get("password") ?? "");
        const confirm = String(f.get("confirm") ?? "");
        setError(null);
        start(async () => {
          const r = await setNewPassword({ password, confirm, next }).catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
          if (r.ok) router.replace(r.to ?? "/");
          else setError(r.error);
        });
      }}
    >
      <NewPasswordFields label="Kata sandi baru" />
      {error && (
        <p role="alert" className="text-small text-err-tx">
          {error}
        </p>
      )}
      <Button type="submit" fullWidth disabled={pending || !complete}>
        {pending ? "Menyimpan…" : "Simpan dan masuk"}
      </Button>
    </form>
  );
}

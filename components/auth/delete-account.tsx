"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteAccount } from "@/app/akun/actions";
import { Button, Field, useFormComplete } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export function DeleteAccount() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [reauth, setReauth] = useState(false);
  const [pending, start] = useTransition();
  const { form, complete } = useFormComplete();
  return (
    <form
      {...form}
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const confirm = String(new FormData(e.currentTarget).get("confirm") ?? "");
        setError(null);
        start(async () => {
          const r = await deleteAccount({ confirm }).catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
          if (r.ok) return router.replace(r.to ?? "/");
          setError(r.error);
          setReauth("reauth" in r && !!r.reauth);
        });
      }}
    >
      <Field label="Ketik HAPUS untuk konfirmasi" name="confirm" autoComplete="off" autoCapitalize="characters" error={error ?? undefined} required pattern="\s*[Hh][Aa][Pp][Uu][Ss]\s*" />
      {reauth ? (
        <Button
          type="button"
          fullWidth
          onClick={async () => {
            await createClient().auth.signOut();
            router.replace("/masuk?next=/legal/hapus-akun");
          }}
        >
          Masuk ulang
        </Button>
      ) : (
        <Button type="submit" variant="destructive" fullWidth disabled={pending || !complete}>
          {pending ? "Menghapus…" : "Hapus akun saya permanen"}
        </Button>
      )}
    </form>
  );
}

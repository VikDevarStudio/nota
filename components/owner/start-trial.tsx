"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startTrial } from "@/app/owner/langganan/actions";
import { Button } from "@/components/ui";

export function StartTrial() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      {error && (
        <p role="alert" className="text-small text-err-tx">
          {error}
        </p>
      )}
      <Button
        variant="dark"
        fullWidth
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await startTrial().catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
            if (r.ok) router.replace("/owner/ringkasan");
            else setError(r.error);
          })
        }
      >
        {pending ? "Memulai…" : "Mulai coba gratis 7 hari"}
      </Button>
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelMyReservation } from "@/app/reservasi/actions";
import { Button, Dialog } from "@/components/ui";

export function CancelReservation({ id, code }: { id: string; code: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function confirm() {
    if (pending) return;
    setError(null);
    start(async () => {
      const res = await cancelMyReservation(id);
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(res.error ?? "Reservasi tidak bisa dibatalkan.");
      }
    });
  }

  return (
    <>
      <Button variant="destructive" fullWidth onClick={() => setOpen(true)}>
        Batalkan reservasi
      </Button>
      <Dialog
        open={open}
        onOpenChange={(v) => !pending && setOpen(v)}
        title={`Batalkan reservasi ${code}?`}
        actions={
          <>
            <Button variant="destructive" fullWidth disabled={pending} onClick={confirm}>
              {pending ? "Membatalkan..." : "Ya, batalkan"}
            </Button>
            <Button variant="secondary" fullWidth disabled={pending} onClick={() => setOpen(false)}>
              Kembali
            </Button>
          </>
        }
      >
        Reservasi yang sudah dibatalkan tidak bisa dikembalikan.
        {error && (
          <p role="alert" className="mt-2 text-small text-err-tx">
            {error}
          </p>
        )}
      </Dialog>
    </>
  );
}

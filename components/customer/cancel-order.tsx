"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Dialog } from "@/components/ui";
import { cancelMyOrder } from "@/app/owner/pesanan/actions";

/** FR-10: the customer may cancel only while the order is still "baru". */
export function CancelOrder({ orderId, code }: { orderId: string; code: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function confirm() {
    if (pending) return;
    setError(null);
    start(async () => {
      const res = await cancelMyOrder(orderId);
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(res.error ?? "Pesanan tidak bisa dibatalkan.");
      }
    });
  }

  return (
    <>
      <Button variant="destructive" fullWidth onClick={() => setOpen(true)}>
        Batalkan pesanan
      </Button>
      <Dialog
        open={open}
        onOpenChange={(v) => !pending && setOpen(v)}
        title={`Batalkan pesanan ${code}?`}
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
        Pesanan yang sudah dibatalkan tidak bisa dikembalikan.
        {error && (
          <p role="alert" className="mt-2 text-small text-err-tx">
            {error}
          </p>
        )}
      </Dialog>
    </>
  );
}

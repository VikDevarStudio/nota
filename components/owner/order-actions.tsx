"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/owner/pesanan/actions";
import { Button, Dialog, Field } from "@/components/ui";
import { FormError } from "./form-error";

type Status = "baru" | "diproses" | "siap";

const NEXT: Record<Status, { to: "diproses" | "siap" | "selesai"; label: string }> = {
  baru: { to: "diproses", label: "Terima dan proses" },
  diproses: { to: "siap", label: "Tandai siap" },
  siap: { to: "selesai", label: "Tandai selesai" },
};

/** FR-05: bottom action bar of the owner order detail. The database enforces the state machine. */
export function OrderActions({ orderId, status, unpaid }: { orderId: string; status: Status; unpaid: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState("");
  const next = NEXT[status];
  const canCancel = status === "baru" || status === "diproses";

  function run(to: "diproses" | "siap" | "selesai" | "dibatalkan") {
    setError(undefined);
    startTransition(async () => {
      const r = await setOrderStatus({ orderId, status: to, reason: to === "dibatalkan" ? reason.trim() || undefined : undefined });
      setConfirmOpen(false);
      if (r.ok) router.refresh();
      else setError(r.error ?? "Gagal mengubah status. Coba lagi.");
    });
  }

  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex shrink-0 flex-col gap-2 bg-white px-4 py-3 shadow-nav">
      {status === "baru" && unpaid && <p className="font-sans text-small text-warn-tx">Pesanan belum dibayar</p>}
      <FormError message={error} />
      {canCancel && (
        <Button variant="destructive" size="compact" fullWidth disabled={pending} onClick={() => setConfirmOpen(true)}>
          Batalkan pesanan
        </Button>
      )}
      <Button size="compact" fullWidth disabled={pending} onClick={() => run(next.to)}>
        {pending && !confirmOpen ? "Menyimpan…" : next.label}
      </Button>
      <Dialog
        open={confirmOpen}
        onOpenChange={(o) => !pending && setConfirmOpen(o)}
        title="Batalkan pesanan?"
        actions={
          <>
            <Button variant="destructive" fullWidth disabled={pending} onClick={() => run("dibatalkan")}>
              {pending ? "Membatalkan…" : "Ya, batalkan"}
            </Button>
            <Button variant="secondary" fullWidth disabled={pending} onClick={() => setConfirmOpen(false)}>
              Kembali
            </Button>
          </>
        }
      >
        <Field label="Alasan (opsional)" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
      </Dialog>
    </div>
  );
}

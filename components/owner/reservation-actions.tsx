"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setReservationStatus } from "@/app/owner/reservasi/actions";
import { Button, Dialog } from "@/components/ui";
import { FormError } from "./form-error";
import { SelectField } from "./select-field";

type Table = { id: string; number: number; capacity: number };

/** FR-09: owner actions on one reservation. `tables` are already filtered to those that fit. */
export function ReservationActions({
  id,
  status,
  tables,
}: {
  id: string;
  status: "menunggu" | "dikonfirmasi";
  tables: Table[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [open, setOpen] = useState(false);
  const [tableId, setTableId] = useState("");
  const waiting = status === "menunggu";

  function run(to: "dikonfirmasi" | "selesai" | "dibatalkan") {
    setError(undefined);
    startTransition(async () => {
      const r = await setReservationStatus({ reservationId: id, status: to, tableId: to === "dikonfirmasi" ? tableId : undefined });
      setOpen(false);
      if (r.ok) router.refresh();
      else setError(r.error ?? "Gagal mengubah status. Coba lagi.");
    });
  }

  return (
    <div className="flex flex-col gap-2 pt-2">
      {waiting &&
        (tables.length === 0 ? (
          <p className="font-sans text-small text-warn-tx">Tidak ada meja aktif yang muat untuk tamu ini.</p>
        ) : (
          <SelectField id={`meja-${id}`} label="Meja" value={tableId} onChange={(e) => setTableId(e.target.value)}>
            <option value="">Pilih meja</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                Meja {t.number} · {t.capacity} orang
              </option>
            ))}
          </SelectField>
        ))}
      <FormError message={error} />
      <div className="flex gap-2">
        <Button variant="destructive" size="compact" fullWidth disabled={pending} onClick={() => setOpen(true)}>
          {waiting ? "Tolak" : "Batalkan"}
        </Button>
        <Button size="compact" fullWidth disabled={pending || (waiting && !tableId)} onClick={() => run(waiting ? "dikonfirmasi" : "selesai")}>
          {pending && !open ? "Menyimpan…" : waiting ? "Konfirmasi" : "Tandai selesai"}
        </Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => !pending && setOpen(o)}
        title={waiting ? "Tolak reservasi?" : "Batalkan reservasi?"}
        actions={
          <>
            <Button variant="destructive" fullWidth disabled={pending} onClick={() => run("dibatalkan")}>
              {pending ? "Memproses…" : waiting ? "Ya, tolak" : "Ya, batalkan"}
            </Button>
            <Button variant="secondary" fullWidth disabled={pending} onClick={() => setOpen(false)}>
              Kembali
            </Button>
          </>
        }
      >
        Reservasi ini akan dibatalkan dan deposit yang masih terbuka ditutup.
      </Dialog>
    </div>
  );
}

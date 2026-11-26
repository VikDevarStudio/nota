"use client";

import { useState } from "react";
import { Button, Chip, Dialog, Stepper, Toggle } from "@/components/ui";

export function ToggleDemo() {
  const [on, setOn] = useState(true);
  const [off, setOff] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <Toggle aria-label="Aktif" checked={on} onCheckedChange={setOn} />
        <Toggle aria-label="Nonaktif" checked={off} onCheckedChange={setOff} />
        <Toggle aria-label="Tidak tersedia" checked disabled onCheckedChange={() => {}} />
      </div>
      <Toggle
        label="QRIS"
        helper={on ? "Aktif: pelanggan bisa membayar dengan QRIS" : "Nonaktif: pelanggan tidak melihat metode ini"}
        checked={on}
        onCheckedChange={setOn}
      />
    </div>
  );
}

export function StepperDemo() {
  const [n, setN] = useState(1);
  return (
    <div className="flex items-center justify-between rounded-panel bg-white px-4 py-3 shadow-l1">
      <span className="font-sans text-body font-semibold">Nasi Ayam Penyet</span>
      <Stepper value={n} onChange={setN} min={0} max={5} />
    </div>
  );
}

export function ChipDemo() {
  const [cat, setCat] = useState("Semua");
  const [meja, setMeja] = useState(12);
  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto [scrollbar-width:none] px-4 py-1">
        {["Semua", "Makanan", "Minuman", "Camilan"].map((c) => (
          <Chip key={c} selected={cat === c} onClick={() => setCat(c)}>
            {c}
          </Chip>
        ))}
        <Chip disabled>Penuh</Chip>
      </div>
      <div className="flex gap-2">
        {[11, 12, 13].map((m) => (
          <Chip key={m} mono selected={meja === m} disabled={m === 13} onClick={() => setMeja(m)}>
            {m}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="destructive" size="compact" onClick={() => setOpen(true)}>
        Batalkan pesanan
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Batalkan pesanan A-0412?"
        actions={
          <>
            <Button variant="destructive" fullWidth onClick={() => setOpen(false)}>
              Ya, batalkan
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setOpen(false)}>
              Kembali
            </Button>
          </>
        }
      >
        Pesanan yang dibatalkan tidak bisa dikembalikan.
      </Dialog>
    </>
  );
}

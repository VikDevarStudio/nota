"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { savePaymentSettings } from "@/app/owner/actions";
import type { PaymentSettings } from "@/lib/data/catalog";
import { Button, Field, Toggle } from "@/components/ui";
import { FormError } from "./form-error";

const DEFAULTS: PaymentSettings = {
  online_enabled: true,
  qris: true,
  transfer: false,
  ewallet: false,
  bank_name: null,
  bank_account: null,
  bank_holder: null,
  ewallet_number: null,
};

const METHODS = [
  { key: "qris", label: "QRIS", on: "Aktif: pelanggan bisa membayar dengan QRIS" },
  { key: "transfer", label: "Transfer bank", on: "Aktif: pelanggan bisa membayar dengan transfer bank" },
  { key: "ewallet", label: "E-wallet", on: "Aktif: pelanggan bisa membayar dengan e-wallet" },
] as const;

const OFF = "Nonaktif: pelanggan tidak melihat metode ini";

/** FR-12: Owner "Metode pembayaran" settings. */
export function PaymentSettingsForm({ initial }: { initial: PaymentSettings | null }) {
  const router = useRouter();
  const [s, setS] = useState<PaymentSettings>(initial ?? DEFAULTS);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const patch = (p: Partial<PaymentSettings>) => {
    setSaved(false);
    setS((cur) => ({ ...cur, ...p }));
  };
  const text = (v: string | null) => v ?? "";
  const orNull = (v: string | null) => (v && v.trim() ? v.trim() : null);

  function save() {
    setError(undefined);
    setSaved(false);
    startTransition(async () => {
      const r = await savePaymentSettings({
        online_enabled: s.online_enabled,
        qris: s.qris,
        transfer: s.transfer,
        ewallet: s.ewallet,
        bank_name: orNull(s.bank_name),
        bank_account: orNull(s.bank_account),
        bank_holder: orNull(s.bank_holder),
        ewallet_number: orNull(s.ewallet_number),
      });
      if (r.ok) {
        setSaved(true);
        router.refresh();
      } else setError(r.error ?? "Gagal menyimpan. Coba lagi.");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <Toggle
        label="Pembayaran online"
        helper={s.online_enabled ? "Aktif: pelanggan bisa membayar lewat aplikasi" : "Nonaktif: pelanggan tidak bisa membayar online"}
        checked={s.online_enabled}
        onCheckedChange={(v) => patch({ online_enabled: v })}
      />
      {METHODS.map((m) => (
        <Toggle
          key={m.key}
          label={m.label}
          helper={s[m.key] ? m.on : OFF}
          checked={s[m.key]}
          disabled={!s.online_enabled}
          onCheckedChange={(v) => patch({ [m.key]: v })}
        />
      ))}

      <div className="mt-2 flex flex-col gap-4 rounded-panel bg-white p-4 shadow-l1">
        <div>
          <h2 className="font-display text-sub font-semibold">Info rekening restoran</h2>
          <p className="font-sans text-small text-ink-2">
            Hanya informasi profil. Pembayaran pelanggan diproses lewat Midtrans (QRIS, virtual account bank, GoPay/ShopeePay).
          </p>
        </div>
        <Field label="Nama bank" value={text(s.bank_name)} maxLength={40} onChange={(e) => patch({ bank_name: e.target.value })} />
        <Field
          label="Nomor rekening"
          value={text(s.bank_account)}
          maxLength={40}
          inputMode="numeric"
          style={{ fontVariantNumeric: "tabular-nums" }}
          onChange={(e) => patch({ bank_account: e.target.value })}
        />
        <Field label="Atas nama" value={text(s.bank_holder)} maxLength={80} onChange={(e) => patch({ bank_holder: e.target.value })} />
        <Field
          label="Nomor e-wallet"
          value={text(s.ewallet_number)}
          maxLength={30}
          inputMode="tel"
          style={{ fontVariantNumeric: "tabular-nums" }}
          onChange={(e) => patch({ ewallet_number: e.target.value })}
        />
      </div>

      <FormError message={error} />
      {saved && (
        <p role="status" className="font-sans text-small font-medium text-ok">
          Pengaturan pembayaran tersimpan.
        </p>
      )}
      <Button fullWidth disabled={pending} onClick={save}>
        {pending ? "Menyimpan…" : "Simpan"}
      </Button>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { checkSubscription, paySubscription } from "@/app/owner/langganan/actions";
import { Button } from "@/components/ui";
import { cx } from "@/components/ui/cx";

const METHODS = [
  { id: "qris", label: "QRIS", hint: "Scan dengan aplikasi bank atau e-wallet" },
  { id: "transfer", label: "Transfer bank", hint: "Virtual account BCA, BNI, BRI, Permata" },
  { id: "ewallet", label: "E-wallet", hint: "GoPay, ShopeePay" },
] as const;

/** Pay the next 30 days via Midtrans Snap (sandbox), then re-check the status on return. */
export function SubscriptionPay({ returned }: { returned: boolean }) {
  const router = useRouter();
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("qris");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const check = () =>
    start(async () => {
      const r = await checkSubscription().catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
      if (!r.ok) return setMsg(r.error);
      setMsg(r.status === "lunas" ? "Pembayaran diterima. Langganan diperpanjang 30 hari." : "Belum ada pembayaran yang masuk.");
      router.refresh();
    });

  useEffect(() => {
    if (returned) check(); // back from Midtrans
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returned]);

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Metode pembayaran" className="flex flex-col gap-2">
        {METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={method === m.id}
            onClick={() => setMethod(m.id)}
            className={cx("press flex min-h-14 flex-col items-start justify-center rounded-panel border-[1.5px] bg-white px-4 py-2 text-left", method === m.id ? "border-ink" : "border-line")}
          >
            <span className="text-body font-semibold">{m.label}</span>
            <span className="text-small text-ink-2">{m.hint}</span>
          </button>
        ))}
      </div>
      {msg && (
        <p role="status" className="text-small text-ink-2">
          {msg}
        </p>
      )}
      <Button
        fullWidth
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const r = await paySubscription(method).catch(() => ({ ok: false as const, error: "Koneksi bermasalah. Coba lagi." }));
            if (!r.ok) return setMsg(r.error);
            if (r.redirectUrl) window.location.assign(r.redirectUrl);
            else check();
          })
        }
      >
        {pending ? "Memproses…" : "Bayar Rp 249.000 · 30 hari"}
      </Button>
      <Button variant="secondary" fullWidth disabled={pending} onClick={check}>
        Saya sudah bayar, cek status
      </Button>
    </div>
  );
}

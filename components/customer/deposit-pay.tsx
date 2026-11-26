"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { checkDeposit, payDeposit } from "@/app/reservasi/actions";
import { methodLabel, type PayMethod } from "@/components/customer/pay-method";
import { MethodList, SandboxNote, VerifyCard } from "@/components/customer/pay-parts";
import { Button } from "@/components/ui";

const POLL_MS = 4000;
const POLL_MAX_MS = 60_000;

/** Deposit payment: pick a method, go to Midtrans, verify on return (same flow as /bayar). */
export function DepositPay({ reservationId, amount, methods, returned }: { reservationId: string; amount: number; methods: PayMethod[]; returned: boolean }) {
  const router = useRouter();
  const [verifying, setVerifying] = useState(returned);
  const [method, setMethod] = useState<PayMethod | null>(methods[0] ?? null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const busyRef = useRef(false);

  /** Returns true when polling should stop. */
  const check = useCallback(async () => {
    const res = await checkDeposit(reservationId);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setError(null);
    if (res.status === "lunas") {
      router.replace(`/reservasi/${reservationId}`); // drops the Midtrans query, server re-renders as paid
      router.refresh();
      return true;
    }
    if (res.status === "gagal" || res.status === "kedaluwarsa") {
      setError(res.status === "gagal" ? "Pembayaran gagal. Coba lagi." : "Tagihan kedaluwarsa. Coba bayar lagi.");
      setVerifying(false);
      return true;
    }
    return false;
  }, [reservationId, router]);

  useEffect(() => {
    if (!verifying) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const tick = async () => {
      const stop = await check();
      if (cancelled || stop) return;
      if (Date.now() - started >= POLL_MAX_MS) return setTimedOut(true);
      timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [verifying, check]);

  async function pay() {
    if (!method || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const res = await payDeposit(reservationId, method);
    if (res.ok && res.redirectUrl) {
      window.location.assign(res.redirectUrl); // stay busy: the page is leaving
      return;
    }
    setError(res.ok ? "Halaman pembayaran belum tersedia. Coba lagi." : res.error);
    busyRef.current = false;
    setBusy(false);
  }

  if (methods.length === 0) return <p className="text-body text-ink-2">Restoran ini belum menerima pembayaran online. Hubungi restoran.</p>;

  if (verifying) {
    return (
      <>
        <VerifyCard methodName={methodLabel(method)} total={amount} />
        {timedOut && <p className="text-small text-ink-2">Belum ada konfirmasi. Tekan &quot;Saya sudah bayar&quot; untuk memeriksa lagi.</p>}
        {error && (
          <p role="alert" className="text-small text-err-tx">
            {error}
          </p>
        )}
        <Button
          fullWidth
          onClick={() => {
            setTimedOut(false);
            void check();
          }}
        >
          Saya sudah bayar
        </Button>
        <SandboxNote />
      </>
    );
  }

  return (
    <>
      <MethodList methods={methods} value={method} onChange={setMethod} />
      {error && (
        <p role="alert" className="text-small text-err-tx">
          {error}
        </p>
      )}
      <Button variant="dark" fullWidth disabled={busy || !method} onClick={pay}>
        {busy ? "Memproses..." : "Bayar deposit"}
      </Button>
      <SandboxNote />
    </>
  );
}

"use client";

import { WarningCircle } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes } from "react";
import { checkPayment, payOrder } from "@/app/bayar/actions";
import { Loading } from "@/components/customer/loading";
import { METHOD_LABEL, methodLabel, type PayMethod } from "@/components/customer/pay-method";
import { Button, Stamp, TearLine, TicketCard, TopBar } from "@/components/ui";
import { formatRupiah } from "@/lib/format";

type PaymentStatus = "belum_bayar" | "lunas" | "gagal" | "kedaluwarsa";
type Latest = { method: string; status: PaymentStatus; redirectUrl: string | null; createdAt: string };
type View = "init" | "pilih" | "verifikasi" | "gagal";

const HELPER: Record<PayMethod, string> = {
  qris: "Scan dengan aplikasi bank atau e-wallet",
  transfer: "Virtual account BCA, BNI, BRI, Permata",
  ewallet: "GoPay, ShopeePay",
};
const FRESH_MS = 15 * 60 * 1000;
const POLL_MS = 4000;
const POLL_MAX_MS = 60_000;

function SandboxNote() {
  return (
    <p className="text-small text-ink-2">
      Mode uji (Sandbox): tidak ada uang asli. Selesaikan pembayaran dengan simulator Midtrans.{" "}
      <a href="https://simulator.sandbox.midtrans.com" target="_blank" rel="noopener" className="font-semibold text-cobalt underline">
        Buka simulator
      </a>
    </p>
  );
}

function TextButton({ children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className="press min-h-11 px-3 font-sans text-body font-semibold text-cobalt disabled:text-line-ui">
      {children}
    </button>
  );
}

export function PayView(props: {
  orderId: string;
  code: string;
  restaurantName: string;
  total: number;
  methods: PayMethod[];
  latest: Latest | null;
  attempts: number;
  maxAttempts: number;
  returned: boolean;
}) {
  const { orderId, code, restaurantName, total, methods, latest, maxAttempts, returned } = props;
  const router = useRouter();
  const [view, setView] = useState<View>("init");
  const [attempts, setAttempts] = useState(props.attempts);
  const [status, setStatus] = useState<PaymentStatus | null>(latest?.status ?? null);
  const [method, setMethod] = useState<PayMethod | null>(() => {
    const m = latest?.method as PayMethod | undefined;
    return m && methods.includes(m) ? m : (methods[0] ?? null);
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const busyRef = useRef(false);

  // Decide the first view on the client: it needs the current time.
  useEffect(() => {
    const exhausted = props.attempts >= maxAttempts;
    const fresh = latest?.status === "belum_bayar" && Date.now() - new Date(latest.createdAt).getTime() < FRESH_MS;
    const next: View =
      returned || fresh ? "verifikasi" : latest && (latest.status === "gagal" || latest.status === "kedaluwarsa" || exhausted) ? "gagal" : "pilih";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time initial view, needs the current time
    setView(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Returns true when polling should stop. */
  const check = useCallback(async (): Promise<boolean> => {
    const res = await checkPayment(orderId);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setError(null);
    setAttempts(res.attempts);
    if (res.status === "lunas") {
      router.replace(`/pesanan/${orderId}`);
      return true;
    }
    if (res.status === "gagal" || res.status === "kedaluwarsa") {
      setStatus(res.status);
      setView("gagal");
      return true;
    }
    return false;
  }, [orderId, router]);

  // Verifikasi: check once on mount, then every 4 s for up to 60 s.
  useEffect(() => {
    if (view !== "verifikasi") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const tick = async () => {
      const stop = await check();
      if (cancelled || stop) return;
      if (Date.now() - started >= POLL_MAX_MS) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [view, check]);

  async function manualCheck() {
    if (checking) return;
    setChecking(true);
    setTimedOut(false);
    await check();
    setChecking(false);
  }

  async function pay(m: PayMethod | null) {
    if (!m || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const res = await payOrder(orderId, m);
    if (!res.ok) {
      setError(res.error);
      busyRef.current = false;
      setBusy(false);
      return;
    }
    if (res.redirectUrl) {
      window.location.assign(res.redirectUrl); // stay busy: the page is leaving
      return;
    }
    if (res.status === "lunas") {
      router.replace(`/pesanan/${orderId}`);
      return;
    }
    busyRef.current = false;
    setBusy(false);
    setError("Halaman pembayaran belum tersedia. Coba lagi.");
  }

  function changeMethod() {
    setError(null);
    setView("pilih");
  }

  if (view === "init") return <Loading />;

  const exhausted = attempts >= maxAttempts;
  const currentMethodName = methodLabel(method ?? latest?.method);

  if (view === "verifikasi") {
    return (
      <>
        <TopBar title="Pembayaran" backHref={`/pesanan/${orderId}`} />
        <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-6">
          <TicketCard bodyClassName="p-0">
            <div className="flex flex-col items-center gap-3 p-6 text-center" role="status">
              <span aria-hidden="true" className="size-14 animate-spin rounded-full border-4 border-line border-t-cobalt" />
              <h2 className="font-display text-section font-semibold">Memeriksa pembayaran</h2>
              <p className="text-small text-ink-2">Menunggu konfirmasi dari {currentMethodName}</p>
            </div>
            <TearLine />
            <div className="flex flex-col items-center gap-1 p-4 text-center">
              <span className="num text-section">{formatRupiah(total)}</span>
              <span className="text-small text-ink-2">Biasanya kurang dari 1 menit</span>
            </div>
          </TicketCard>
          {timedOut && <p className="text-small text-ink-2">Belum ada konfirmasi. Tekan &quot;Saya sudah bayar&quot; untuk memeriksa lagi.</p>}
          {error && (
            <p role="alert" className="text-small text-err-tx">
              {error}
            </p>
          )}
          <div className="flex flex-col items-center gap-1">
            <Button fullWidth disabled={checking} onClick={manualCheck}>
              {checking ? "Memeriksa..." : "Saya sudah bayar"}
            </Button>
            {latest?.redirectUrl && (
              <a href={latest.redirectUrl} className="press flex min-h-11 items-center px-3 font-sans text-body font-semibold text-cobalt">
                Buka halaman pembayaran
              </a>
            )}
            {!exhausted && methods.length > 0 && <TextButton onClick={changeMethod}>Ganti metode</TextButton>}
          </div>
          <SandboxNote />
        </main>
      </>
    );
  }

  if (view === "gagal") {
    const expired = status === "kedaluwarsa";
    return (
      <>
        <TopBar title="Pembayaran" backHref={`/pesanan/${orderId}`} />
        <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-6">
          <TicketCard bodyClassName="p-0">
            <div className="flex flex-col items-center gap-3 p-6 text-center">
              <WarningCircle aria-hidden="true" size={48} weight="fill" className="text-stamp" />
              <h2 className="font-display text-section font-semibold">{expired ? "Waktu pembayaran habis" : "Pembayaran gagal"}</h2>
              <Stamp tone="error">Belum bayar</Stamp>
              <p className="text-small text-ink-2">
                {exhausted
                  ? `Batas ${maxAttempts} kali percobaan habis. Pesanan dibatalkan otomatis.`
                  : expired
                    ? "Tagihan sudah kedaluwarsa. Coba bayar lagi untuk membuat tagihan baru."
                    : "Pembayaran tidak berhasil diproses. Kamu bisa mencoba lagi."}
              </p>
            </div>
            <TearLine />
            <div className="flex items-center justify-between gap-3 p-4">
              <span className="text-body text-ink-2">{currentMethodName}</span>
              <span className="num text-section">{formatRupiah(total)}</span>
            </div>
          </TicketCard>
          {error && (
            <p role="alert" className="text-small text-err-tx">
              {error}
            </p>
          )}
          {exhausted ? (
            <Button fullWidth href={`/pesanan/${orderId}`}>
              Kembali ke pesanan
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              <Button fullWidth disabled={busy || !method} onClick={() => pay(method)}>
                {busy ? "Memproses..." : "Coba bayar lagi"}
              </Button>
              <Button variant="secondary" fullWidth disabled={busy} onClick={changeMethod}>
                Ganti metode
              </Button>
            </div>
          )}
        </main>
      </>
    );
  }

  // view === "pilih"
  return (
    <>
      <TopBar title="Pembayaran" backHref={`/pesanan/${orderId}`} />
      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-6">
        <TicketCard bodyClassName="p-0">
          <div className="flex flex-col gap-0.5 p-4">
            <span className="num text-section">{code}</span>
            <span className="font-display text-sub font-semibold">{restaurantName}</span>
          </div>
          <TearLine />
          <div className="flex items-center justify-between p-4">
            <span className="font-sans text-body font-semibold">Total</span>
            <span className="num text-section">{formatRupiah(total)}</span>
          </div>
        </TicketCard>

        {methods.length === 0 ? (
          <p className="text-body text-ink-2">Restoran ini belum menerima pembayaran online. Bayar di kasir.</p>
        ) : exhausted ? (
          <p className="text-body text-err-tx">Batas {maxAttempts} kali percobaan habis. Pesanan dibatalkan otomatis.</p>
        ) : (
          <>
            <div role="radiogroup" aria-label="Metode pembayaran" className="flex flex-col gap-2">
              {methods.map((m) => {
                const selected = method === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setMethod(m)}
                    className={`press flex min-h-14 w-full items-center gap-3 rounded-panel bg-white p-4 text-left ${
                      selected ? "border-2 border-ink" : "border-2 border-transparent shadow-l1"
                    }`}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-sans text-body font-semibold">{METHOD_LABEL[m]}</span>
                      <span className="text-small text-ink-2">{HELPER[m]}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-ink" : "border-line-ui"}`}
                    >
                      {selected && <span className="size-2.5 rounded-full bg-ink" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-small text-ink-2 tabular">
              Percobaan {Math.min(attempts + 1, maxAttempts)} dari {maxAttempts}
            </p>
            {error && (
              <p role="alert" className="text-small text-err-tx">
                {error}
              </p>
            )}
            <Button variant="dark" fullWidth disabled={busy || !method} onClick={() => pay(method)}>
              {busy ? "Memproses..." : "Bayar sekarang"}
            </Button>
          </>
        )}
        <SandboxNote />
      </main>
    </>
  );
}

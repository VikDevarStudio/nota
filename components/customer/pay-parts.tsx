import { METHOD_LABEL, type PayMethod } from "@/components/customer/pay-method";
import { TearLine, TicketCard } from "@/components/ui";
import { formatRupiah } from "@/lib/format";

const HELPER: Record<PayMethod, string> = {
  qris: "Scan dengan aplikasi bank atau e-wallet",
  transfer: "Virtual account BCA, BNI, BRI, Permata",
  ewallet: "GoPay, ShopeePay",
};

export function SandboxNote() {
  return (
    <p className="text-small text-ink-2">
      Mode uji (Sandbox): tidak ada uang asli. Selesaikan pembayaran dengan simulator Midtrans.{" "}
      <a href="https://simulator.sandbox.midtrans.com" target="_blank" rel="noopener" className="font-semibold text-cobalt underline">
        Buka simulator
      </a>
    </p>
  );
}

export function MethodList({ methods, value, onChange }: { methods: PayMethod[]; value: PayMethod | null; onChange: (m: PayMethod) => void }) {
  return (
    <div role="radiogroup" aria-label="Metode pembayaran" className="flex flex-col gap-2">
      {methods.map((m) => {
        const selected = value === m;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m)}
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
  );
}

/** "Memeriksa pembayaran" ticket shown while polling. */
export function VerifyCard({ methodName, total }: { methodName: string; total: number }) {
  return (
    <TicketCard bodyClassName="p-0">
      <div className="flex flex-col items-center gap-3 p-6 text-center" role="status">
        <span aria-hidden="true" className="size-14 animate-spin rounded-full border-4 border-line border-t-cobalt" />
        <h2 className="font-display text-section font-semibold">Memeriksa pembayaran</h2>
        <p className="text-small text-ink-2">Menunggu konfirmasi dari {methodName}</p>
      </div>
      <TearLine />
      <div className="flex flex-col items-center gap-1 p-4 text-center">
        <span className="num text-section">{formatRupiah(total)}</span>
        <span className="text-small text-ink-2">Biasanya kurang dari 1 menit</span>
      </div>
    </TicketCard>
  );
}

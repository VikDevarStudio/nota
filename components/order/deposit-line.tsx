import { formatRupiah } from "@/lib/format";

/** Receipt line for a reservation deposit deducted from this order (shared by customer + owner receipts). */
export function DepositLine({ discount }: { discount: number }) {
  if (discount <= 0) return null;
  return (
    <div className="flex items-center justify-between text-small text-ok">
      <span>Potongan deposit reservasi</span>
      <span className="num">-{formatRupiah(discount)}</span>
    </div>
  );
}

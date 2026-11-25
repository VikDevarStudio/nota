export type PayMethod = "qris" | "transfer" | "ewallet";

export const METHOD_LABEL: Record<PayMethod, string> = {
  qris: "QRIS",
  transfer: "Transfer bank",
  ewallet: "E-wallet",
};

export function methodLabel(method: string | null | undefined): string {
  return method && method in METHOD_LABEL ? METHOD_LABEL[method as PayMethod] : "Pembayaran online";
}

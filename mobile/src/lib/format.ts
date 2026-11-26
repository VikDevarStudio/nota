/** Mirrors nota/lib/format.ts: Rupiah with dot thousands, Jakarta clock. */
export function formatRupiah(n: number): string {
  return `Rp ${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function formatJam(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".");
}

export function formatTanggal(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "short", day: "numeric", month: "short" });
}

export function customerLabel(c: { full_name: string | null; username: string | null } | null | undefined): string {
  if (!c) return "Pelanggan";
  return [c.full_name, c.username && `@${c.username}`].filter(Boolean).join(" · ") || "Pelanggan";
}

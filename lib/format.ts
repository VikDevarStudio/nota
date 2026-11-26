/** "Rp 28.000" (DESIGN.md: rupiah always in mono, dot thousands). */
export function formatRupiah(amount: number): string {
  const n = Math.round(amount);
  const sign = n < 0 ? "-" : "";
  const digits = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp ${digits}`;
}

/** "12.21" (Indonesian time style used across the prototype). */
/** How a restaurant sees who ordered: "Budi Santoso · @budi" (email is never shown). */
export function customerLabel(c: { full_name: string | null; username: string | null } | null | undefined): string {
  if (!c) return "Pelanggan";
  return [c.full_name, c.username && `@${c.username}`].filter(Boolean).join(" · ") || "Pelanggan";
}

export function formatJam(date: Date | string, timeZone = "Asia/Jakarta"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone }).formatToParts(d);
  const h = parts.find((p) => p.type === "hour")?.value ?? "00";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${h}.${m}`;
}

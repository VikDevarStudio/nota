// Pure (server + client) opening-hours helpers.
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type OpeningHours = Partial<Record<(typeof DAYS)[number], { open: string; close: string }>>;

/** "Buka sampai 21.00" / "Tutup" for today's hours (Asia/Jakarta). Pure: pass `now`. */
export function hoursLabel(hours: unknown, isOpen: boolean, now: Date): string {
  if (!isOpen) return "Tutup";
  const h = (hours ?? {}) as OpeningHours;
  const day = DAYS[new Date(now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" })).getDay()];
  const today = h[day];
  return today ? `Buka sampai ${today.close.replace(":", ".")}` : "Buka";
}

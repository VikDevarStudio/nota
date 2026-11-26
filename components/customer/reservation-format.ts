import type { Tables } from "@/lib/database.types";

const DAY = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "Sab 30 Nov" from "YYYY-MM-DD" (pure calendar math, no clock). */
export function dayLabel(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${DAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
}

/** "Sab 30 Nov · 19.00 · 4 orang" */
export function reservationLine(r: Pick<Tables<"reservations">, "date" | "time" | "party_size">): string {
  return `${dayLabel(r.date)} · ${r.time.slice(0, 5).replace(":", ".")} · ${r.party_size} orang`;
}

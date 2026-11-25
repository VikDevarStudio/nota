import { Pill, Stamp } from "@/components/ui";

export type OrderStatusValue = "baru" | "diproses" | "siap" | "selesai" | "dibatalkan";

/** Progress states are sentence-case pills, terminal states are stamps (DESIGN.md §4). */
export function StatusMark({ status }: { status: OrderStatusValue }) {
  switch (status) {
    case "baru":
      return <Pill kind="baru">Baru</Pill>;
    case "diproses":
      return <Pill kind="diproses">Diproses</Pill>;
    case "siap":
      return <Pill kind="buka">Siap</Pill>;
    case "selesai":
      return <Stamp tone="ok">Selesai</Stamp>;
    case "dibatalkan":
      return <Stamp tone="error">Dibatalkan</Stamp>;
  }
}

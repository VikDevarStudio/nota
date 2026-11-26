import { Pill, Stamp } from "@/components/ui";
import type { Tables } from "@/lib/database.types";

export function ReservationMark({ status }: { status: Tables<"reservations">["status"] }) {
  switch (status) {
    case "menunggu":
      return <Pill kind="menunggu">Menunggu</Pill>;
    case "dikonfirmasi":
      return <Stamp tone="ok">Dikonfirmasi</Stamp>;
    case "selesai":
      return <Stamp tone="ok">Selesai</Stamp>;
    case "dibatalkan":
      return <Stamp tone="error">Dibatalkan</Stamp>;
  }
}

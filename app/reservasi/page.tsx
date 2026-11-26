import type { Metadata } from "next";
import { Suspense } from "react";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Loading } from "@/components/customer/loading";
import { reservationLine } from "@/components/customer/reservation-format";
import { ReservationMark } from "@/components/customer/reservation-status";
import { Button, Stamp, TicketCard } from "@/components/ui";
import { depositPaid, listMyReservations } from "@/lib/data/reservations";

export const metadata: Metadata = { title: "Reservasi" };

async function Reservations() {
  const list = await listMyReservations();
  if (list.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-body text-ink-2">Belum ada reservasi.</p>
        <Button href="/jelajah">Jelajahi restoran</Button>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {list.map((r) => (
        <li key={r.id}>
          <TicketCard href={`/reservasi/${r.id}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 truncate font-display text-sub font-semibold">{r.restaurant?.name}</span>
              <ReservationMark status={r.status} />
            </div>
            <p className="mt-1 text-small text-ink-2 tabular">{reservationLine(r)}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="num text-body">{r.code}</span>
              {(r.status === "menunggu" || r.status === "dikonfirmasi") &&
                (depositPaid(r) ? <Stamp tone="ok">Lunas</Stamp> : <Stamp tone="error">Belum bayar</Stamp>)}
            </div>
          </TicketCard>
        </li>
      ))}
    </ul>
  );
}

export default function ReservasiPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="font-display text-title font-bold">Reservasi</h1>
      {/* RLS limits events to rows this user can see. */}
      <RealtimeRefresh channel="my-reservations" watch={[{ table: "reservations" }, { table: "payments" }]} />
      <Suspense fallback={<Loading />}>
        <Reservations />
      </Suspense>
    </main>
  );
}

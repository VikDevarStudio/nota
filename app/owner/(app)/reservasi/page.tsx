import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { customerLabel } from "@/lib/format";
import { ReservationActions } from "@/components/owner/reservation-actions";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { Panel, Pill, Stamp, TableBadge } from "@/components/ui";
import { jakartaDate } from "@/lib/data/dashboard";
import { getMyRestaurant } from "@/lib/data/owner";
import { depositPaid, listRestaurantReservations, type ReservationDetail } from "@/lib/data/reservations";

export const metadata: Metadata = { title: "Reservasi" };

const DAY = 86_400_000;
const label = (d: string) =>
  new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

function StatusMark({ status }: { status: ReservationDetail["status"] }) {
  if (status === "menunggu") return <Pill kind="menunggu">Menunggu</Pill>;
  if (status === "dikonfirmasi") return <Pill kind="buka">Dikonfirmasi</Pill>;
  return status === "selesai" ? <Stamp tone="ok">Selesai</Stamp> : <Stamp tone="error">Dibatalkan</Stamp>;
}

async function ReservationList() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup");
  const today = jakartaDate(new Date()); // after a session read, so request-time
  const tomorrow = jakartaDate(new Date(Date.parse(`${today}T00:00:00Z`) + DAY));
  const list = await listRestaurantReservations(today);

  const groups = new Map<string, ReservationDetail[]>();
  for (const x of list) groups.set(x.date, [...(groups.get(x.date) ?? []), x]);

  return (
    <div className="flex flex-col gap-4">
      <RealtimeRefresh
        channel="owner-reservations"
        watch={[{ table: "reservations", filter: `restaurant_id=eq.${r.id}` }, { table: "payments" }]}
      />
      {list.length === 0 && (
        <Panel>
          <p className="font-sans text-body font-semibold">Belum ada reservasi</p>
          <p className="font-sans text-small text-ink-2">Reservasi dari pelanggan muncul di sini.</p>
        </Panel>
      )}
      {[...groups].map(([date, rows]) => (
        <section key={date} className="flex flex-col gap-2">
          <h2 className="font-display text-sub font-semibold">{date === today ? "Hari ini" : date === tomorrow ? "Besok" : label(date)}</h2>
          <ul className="divide-y divide-line rounded-panel bg-white shadow-l1">
            {rows.map((x) => {
              const open = x.status === "menunggu" || x.status === "dikonfirmasi";
              const fit = r.tables.filter((t) => t.active && t.capacity >= x.party_size);
              return (
                <li key={x.id} className="flex flex-col gap-1 px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="num text-body">{x.code}</span>
                        <span className="shrink-0 font-sans text-body font-semibold tabular">{x.time.slice(0, 5)}</span>
                      </span>
                      <span className="truncate font-sans text-small text-ink-2">
                        {customerLabel(x.customer)} · {x.party_size} orang
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-2">
                        <StatusMark status={x.status} />
                        {x.status !== "dibatalkan" && (depositPaid(x) ? <Stamp tone="ok">Lunas</Stamp> : <Stamp tone="error">Belum bayar</Stamp>)}
                      </span>
                    </span>
                    {x.table && <TableBadge number={x.table.number} />}
                  </div>
                  {open && <ReservationActions id={x.id} status={x.status as "menunggu" | "dikonfirmasi"} tables={fit} />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function ReservasiPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="mb-3 font-display text-title font-bold">Reservasi</h1>
      <Suspense>
        <ReservationList />
      </Suspense>
    </main>
  );
}

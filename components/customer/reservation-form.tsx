"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { cancelMyReservation, createReservation } from "@/app/reservasi/actions";
import { Loading } from "@/components/customer/loading";
import { useHydrated } from "@/components/customer/use-hydrated";
import { Button, Chip, Field, PickerSheet, Stepper } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import type { OpeningHours } from "@/lib/hours";
import { createClient } from "@/lib/supabase/client";

const KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
const DAY = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DEPOSIT = 50000;

/** Jakarta "now" as { date: YYYY-MM-DD, time: HH:MM }. */
function jakartaNow() {
  const now = new Date();
  return {
    date: now.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }),
    time: now.toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }),
  };
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const pad = (n: number) => String(n).padStart(2, "0");

/** "Today" needs the clock, so render only after hydration. */
export function ReservationForm(props: { restaurantId: string; hours: OpeningHours }) {
  return useHydrated() ? <Form {...props} /> : <Loading />;
}

function Form({ restaurantId, hours }: { restaurantId: string; hours: OpeningHours }) {
  const router = useRouter();
  const [now] = useState(jakartaNow);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${now.date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const h = hours[KEYS[d.getUTCDay()]];
    // Closed = no hours that day, or today with the last slot already past.
    const closed = !h || (i === 0 && toMin(now.time) >= toMin(h.close) - 30);
    return { date, label: DAY[d.getUTCDay()], num: d.getUTCDate(), hours: h, closed };
  });
  const [date, setDate] = useState((days.find((d) => !d.closed) ?? days[0]).date);
  const [time, setTime] = useState<string | null>(null);
  const [party, setParty] = useState(2);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Next keeps hidden routes alive (Activity); reset after a submit when the page is hidden.
  const submitted = useRef(false);
  useLayoutEffect(
    () => () => {
      if (!submitted.current) return;
      submitted.current = false;
      setTime(null);
      setNote("");
      setParty(2);
    },
    [],
  );

  const [full, setFull] = useState<string[]>([]);
  const [mine, setMine] = useState<{ id: string; code: string; time: string; payments: { status: string }[] } | null>(null);
  useEffect(() => {
    let live = true;
    const db = createClient();
    // RLS: a customer only sees their own reservations. One active per day per restaurant (DB enforces).
    db.from("reservations").select("id, code, time, payments(status)").eq("restaurant_id", restaurantId).eq("date", date).in("status", ["menunggu", "dikonfirmasi"]).limit(1).maybeSingle()
      .then(({ data }) => live && setMine(data));
    db
      .rpc("reservation_full_slots", { p_restaurant_id: restaurantId, p_date: date, p_party_size: party })
      .then(({ data }) => {
        if (!live) return;
        const list = (data ?? []).map((t) => t.slice(0, 5));
        setFull(list);
        // Back-navigation keeps old form state; drop a picked time that is now full.
        setTime((t) => (t && list.includes(t) ? null : t));
      });
    return () => {
      live = false;
    };
  }, [restaurantId, date, party]);

  const day = days.find((d) => d.date === date)!;
  const slots: string[] = [];
  if (day.hours) {
    for (let m = toMin(day.hours.open); m < toMin(day.hours.close); m += 30) {
      const t = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      if (date !== now.date || t > now.time) slots.push(t);
    }
  }

  // Common rule: one booking per day per restaurant; changing time = cancel the unpaid one, then rebook.
  function replace() {
    if (!mine) return;
    setError(null);
    start(async () => {
      const res = await cancelMyReservation(mine.id);
      if (res.ok) setMine(null);
      else setError(res.error ?? "Gagal membatalkan.");
    });
  }

  function submit() {
    if (!time || mine || pending) return;
    setError(null);
    start(async () => {
      const res = await createReservation({ restaurantId, date, time, partySize: party, note: note.trim() || undefined });
      if (!res.ok) return setError(res.error);
      submitted.current = true;
      router.push(`/reservasi/${res.id}`);
    });
  }

  return (
    <>
      <section aria-label="Tanggal" className="flex flex-col gap-2">
        <h2 className="font-display text-sub font-semibold">Tanggal</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
          {days.map((d) => (
            <Chip
              key={d.date}
              selected={d.date === date}
              disabled={d.closed}
              aria-label={d.closed ? `${d.label} ${d.num}, tutup` : undefined}
              onClick={() => {
                setDate(d.date);
                setTime(null);
              }}
              className={`h-16 w-16 flex-col px-0 ${d.closed ? "gap-0.5 bg-line! text-ink-3! shadow-none!" : "gap-1"}`}
            >
              <span className="text-caption leading-none tabular">{d.label}</span>
              <span className="font-display text-section font-semibold leading-none">{d.num}</span>
              {d.closed && <span className="text-[0.625rem] font-semibold leading-none">Tutup</span>}
            </Chip>
          ))}
        </div>
      </section>

      <section aria-label="Jam" className="flex flex-col gap-2">
        <h2 className="font-display text-sub font-semibold">Jam</h2>
        {mine ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-body text-ink-2">
              Kamu sudah punya reservasi{" "}
              <Link href={`/reservasi/${mine.id}`} className="num font-semibold text-cobalt underline">
                {mine.code}
              </Link>{" "}
              jam <span className="tabular">{mine.time.slice(0, 5).replace(":", ".")}</span> di tanggal ini.{" "}
              {mine.payments.some((p) => p.status === "lunas")
                ? "Depositnya sudah dibayar, hubungi restoran untuk ganti jam."
                : "Mau ganti jam? Reservasi lama dibatalkan dulu."}
            </p>
            {!mine.payments.some((p) => p.status === "lunas") && (
              <Button variant="secondary" size="compact" disabled={pending} onClick={replace}>
                Batalkan & pilih jam lain
              </Button>
            )}
          </div>
        ) : slots.length === 0 ? (
          <p className="text-body text-ink-2">
            {day.hours ? "Tidak ada jam tersisa hari ini, pilih tanggal lain." : "Restoran tutup di hari ini, pilih tanggal lain."}
          </p>
        ) : (
          <PickerSheet
            label="Pilih jam"
            placeholder="Pilih jam"
            value={time}
            onChange={setTime}
            groups={[
              { label: "Pagi", test: (h: number) => h < 11 },
              { label: "Siang", test: (h: number) => h >= 11 && h < 15 },
              { label: "Sore", test: (h: number) => h >= 15 && h < 18 },
              { label: "Malam", test: (h: number) => h >= 18 },
            ]
              .map((g) => ({ label: g.label, options: slots.filter((t) => g.test(Number(t.slice(0, 2)))).map((t) => ({ value: t, label: t.replace(":", "."), disabled: full.includes(t), hint: full.includes(t) ? "Penuh" : undefined })) }))
              .filter((g) => g.options.length > 0)}
          />
        )}
      </section>

      <section className="flex items-center justify-between">
        <h2 className="font-display text-sub font-semibold">Jumlah orang</h2>
        <Stepper value={party} onChange={setParty} min={1} max={20} label="Jumlah orang" />
      </section>

      <Field label="Catatan (opsional)" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Mis. kursi bayi, dekat jendela" />

      <p className="text-small text-ink-2">
        Deposit <span className="num">{formatRupiah(DEPOSIT)}</span>, dipotong dari tagihan di restoran.
      </p>
      {error && (
        <p role="alert" className="text-small text-err-tx">
          {error}
        </p>
      )}
      <Button fullWidth disabled={!time || !!mine || pending} onClick={submit}>
        {pending ? "Memproses..." : "Lanjut ke deposit"}
      </Button>
    </>
  );
}

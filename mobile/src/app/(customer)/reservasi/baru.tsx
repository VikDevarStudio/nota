import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, Empty, ErrorText, Field, Loading } from "@/components/nota/ui";
import { DAY, DEPOSIT, dayKey, jakartaNow, must, useLive, type OpeningHours } from "@/features/customer/data";
import { PickerSheet, Screen, Stepper } from "@/features/customer/ui";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { C, F, R, S, T } from "@/theme";

type Resto = { id: string; name: string; slug: string; opening_hours: OpeningHours | null };
type Mine = { id: string; code: string; time: string; payments: { status: string }[] };

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const pad = (n: number) => String(n).padStart(2, "0");

export default function ReservasiBaru() {
  const { r: slug } = useLocalSearchParams<{ r?: string }>();
  const { data, error } = useLive(`resv-resto-${slug}`, async () =>
    slug ? (must(await supabase.from("restaurants").select("id, name, slug, opening_hours").eq("slug", slug).maybeSingle()) as Resto | null) : null,
  );
  if (data === undefined) return error ? <Screen><ErrorText>{error}</ErrorText></Screen> : <Loading />;
  if (!data)
    return (
      <Screen>
        <Empty title="Pilih restoran dulu untuk reservasi.">
          <Button title="Jelajahi restoran" onPress={() => router.navigate("/jelajah")} />
        </Empty>
      </Screen>
    );
  return <Form restaurant={data} />;
}

function Form({ restaurant }: { restaurant: Resto }) {
  const hours = restaurant.opening_hours ?? {};
  const [now] = useState(jakartaNow);
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${now.date}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        const date = d.toISOString().slice(0, 10);
        const h = hours[dayKey(date)];
        // Closed = no hours that day, or today with the last slot already past.
        const closed = !h || (i === 0 && toMin(now.time) >= toMin(h.close) - 30);
        return { date, label: DAY[d.getUTCDay()], num: d.getUTCDate(), hours: h, closed };
      }),
    [now, hours],
  );
  const [date, setDate] = useState((days.find((d) => !d.closed) ?? days[0]).date);
  const [time, setTime] = useState<string | null>(null);
  const [party, setParty] = useState(2);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [full, setFull] = useState<string[]>([]);
  const [mine, setMine] = useState<Mine | null>(null);
  const [tick, setTick] = useState(0);
  const uid = useSession().session!.user.id;

  useEffect(() => {
    let live = true;
    // Filter by customer: an owner account also sees its restaurant's reservations via RLS. One active per day per restaurant (DB enforces).
    supabase
      .from("reservations")
      .select("id, code, time, payments(status)")
      .eq("restaurant_id", restaurant.id)
      .eq("customer_id", uid)
      .eq("date", date)
      .in("status", ["menunggu", "dikonfirmasi"])
      .limit(1)
      .maybeSingle()
      .then(({ data }) => live && setMine(data as Mine | null));
    supabase.rpc("reservation_full_slots", { p_restaurant_id: restaurant.id, p_date: date, p_party_size: party }).then(({ data }) => {
      if (!live) return;
      const list = ((data ?? []) as string[]).map((t) => t.slice(0, 5));
      setFull(list);
      setTime((t) => (t && list.includes(t) ? null : t));
    });
    return () => {
      live = false;
    };
  }, [restaurant.id, uid, date, party, tick]);

  const day = days.find((d) => d.date === date)!;
  const slots: string[] = [];
  if (day.hours) {
    for (let m = toMin(day.hours.open); m < toMin(day.hours.close); m += 30) {
      const t = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      if (date !== now.date || t > now.time) slots.push(t);
    }
  }
  const minePaid = !!mine?.payments.some((p) => p.status === "lunas");

  // One booking per day per restaurant; changing time = cancel the unpaid one, then rebook.
  async function replace() {
    if (!mine) return;
    setError(null);
    setPending(true);
    const res = await api("cancelMyReservation", { reservationId: mine.id });
    setPending(false);
    if (res.ok) setMine(null);
    else setError(res.error ?? "Gagal membatalkan.");
  }

  async function submit() {
    if (!time || mine || pending) return;
    setError(null);
    setPending(true);
    const res = await api<{ id: string; code: string }>("createReservation", { restaurantId: restaurant.id, date, time, partySize: party, note: note.trim() || undefined });
    setPending(false);
    if (!res.ok) {
      setTick((n) => n + 1); // e.g. "Slot penuh": refresh full slots
      return setError(res.error);
    }
    router.replace(`/(customer)/reservasi/${res.id}`);
  }

  return (
    <Screen>
      <Text style={T.title} accessibilityRole="header">{restaurant.name}</Text>

      <View style={{ gap: 8 }}>
        <Text style={T.sub}>Tanggal</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}>
          {days.map((d) => {
            const sel = d.date === date;
            return (
              <Pressable
                key={d.date}
                accessibilityRole="button"
                accessibilityLabel={d.closed ? `${d.label} ${d.num}, tutup` : `${d.label} ${d.num}`}
                accessibilityState={{ selected: sel, disabled: d.closed }}
                disabled={d.closed}
                onPress={() => {
                  setDate(d.date);
                  setTime(null);
                }}
                style={{ width: 64, height: 64, borderRadius: R.panel, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: d.closed ? C.line : sel ? C.ink : C.white, ...(sel || d.closed ? {} : S.l1) }}
              >
                <Text style={[T.caption, { color: d.closed ? C.ink3 : sel ? C.white : C.ink2 }]}>{d.label}</Text>
                <Text style={[T.section, { lineHeight: 22, color: d.closed ? C.ink3 : sel ? C.white : C.ink }]}>{d.num}</Text>
                {d.closed && <Text style={{ fontFamily: F.sansSemi, fontSize: 10, color: C.ink3 }}>Tutup</Text>}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={T.sub}>Jam</Text>
        {mine ? (
          <View style={{ gap: 12, alignItems: "flex-start" }}>
            <Text style={[T.body, { color: C.ink2 }]}>
              Kamu sudah punya reservasi{" "}
              <Text accessibilityRole="link" onPress={() => router.push(`/(customer)/reservasi/${mine.id}`)} style={[T.num, { color: C.cobalt, textDecorationLine: "underline" }]}>
                {mine.code}
              </Text>{" "}
              jam {mine.time.slice(0, 5).replace(":", ".")} di tanggal ini.{" "}
              {minePaid ? "Depositnya sudah dibayar, hubungi restoran untuk ganti jam." : "Mau ganti jam? Reservasi lama dibatalkan dulu."}
            </Text>
            {!minePaid && <Button title="Batalkan & pilih jam lain" variant="secondary" disabled={pending} onPress={replace} />}
          </View>
        ) : slots.length === 0 ? (
          <Text style={[T.body, { color: C.ink2 }]}>{day.hours ? "Tidak ada jam tersisa hari ini, pilih tanggal lain." : "Restoran tutup di hari ini, pilih tanggal lain."}</Text>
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
              .map((g) => ({
                label: g.label,
                options: slots
                  .filter((t) => g.test(Number(t.slice(0, 2))))
                  .map((t) => ({ value: t, label: t.replace(":", "."), disabled: full.includes(t), hint: full.includes(t) ? "Penuh" : undefined })),
              }))
              .filter((g) => g.options.length > 0)}
          />
        )}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={T.sub}>Jumlah orang</Text>
        <Stepper value={party} onChange={setParty} min={1} max={20} label="Jumlah orang" />
      </View>

      <Field label="Catatan (opsional)" value={note} maxLength={200} onChangeText={setNote} placeholder="Mis. kursi bayi, dekat jendela" />

      <Text style={T.small}>
        Deposit <Text style={[T.num, { fontSize: 13 }]}>{formatRupiah(DEPOSIT)}</Text>, dipotong dari tagihan di restoran.
      </Text>
      <ErrorText>{error}</ErrorText>
      <Button title={pending ? "Memproses..." : "Lanjut ke deposit"} loading={pending} disabled={!time || !!mine} onPress={submit} />
    </Screen>
  );
}

import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { Button, Card, ErrorText, Pill, Stamp, SkeletonList } from "@/components/nota/ui";
import { api } from "@/lib/api";
import { customerLabel } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { isPaid, jakartaDate, must, RESERVATION_SELECT, useLive, type DiningTable, type Reservation } from "@/features/owner/data";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { Chip, List, OwnerPage, SectionTitle, Sep, TableBadge } from "@/features/owner/ui";
import { C, F, T } from "@/theme";

const DAY = 86_400_000;
const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

function StatusMark({ status }: { status: Reservation["status"] }) {
  if (status === "menunggu") return <Pill tone="hl">Menunggu</Pill>;
  if (status === "dikonfirmasi") return <Pill tone="ok">Dikonfirmasi</Pill>;
  return status === "selesai" ? <Stamp tone="ok">Selesai</Stamp> : <Stamp tone="error">Dibatalkan</Stamp>;
}

/** FR-09: upcoming reservations grouped by day; confirm with a fitting table, finish, or cancel (via server bridge). */
export default function Reservasi() {
  const { r } = useMyRestaurant();
  const today = jakartaDate();
  const tomorrow = jakartaDate(new Date(Date.parse(`${today}T00:00:00Z`) + DAY));
  const { data, error, refresh, refreshing, pull } = useLive(
    async () => {
      const [list, tables] = await Promise.all([
        supabase.from("reservations").select(RESERVATION_SELECT).eq("restaurant_id", r.id).gte("date", jakartaDate()).order("date").order("time").limit(100),
        supabase.from("tables").select("*").eq("restaurant_id", r.id).order("number"),
      ]);
      // Cancelled without a paid deposit = expired/abandoned; hidden like on the web.
      const rows = (must(list) as Reservation[]).filter((x) => x.status !== "dibatalkan" || isPaid(x));
      return { rows, tables: must(tables) as DiningTable[] };
    },
    [{ table: "reservations", filter: `restaurant_id=eq.${r.id}` }, { table: "payments" }],
  );

  const groups = new Map<string, Reservation[]>();
  for (const x of data?.rows ?? []) groups.set(x.date, [...(groups.get(x.date) ?? []), x]);

  return (
    <OwnerPage header onRefresh={pull} refreshing={refreshing}>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <SkeletonList />}
      {data && data.rows.length === 0 && (
        <Card>
          <Text style={[T.body, { fontFamily: F.sansSemi }]}>Belum ada reservasi</Text>
          <Text style={T.small}>Reservasi dari pelanggan muncul di sini.</Text>
        </Card>
      )}
      {[...groups].map(([date, rows]) => (
        <View key={date} style={{ gap: 8 }}>
          <SectionTitle>{date === today ? "Hari ini" : date === tomorrow ? "Besok" : label(date)}</SectionTitle>
          <List>
            {rows.map((x, i) => (
              <View key={x.id}>
                {i > 0 && <Sep />}
                <ReservationRow x={x} tables={data!.tables.filter((t) => t.active && t.capacity >= x.party_size)} onChanged={refresh} />
              </View>
            ))}
          </List>
        </View>
      ))}
    </OwnerPage>
  );
}

function ReservationRow({ x, tables, onChanged }: { x: Reservation; tables: DiningTable[]; onChanged: () => void }) {
  const [tableId, setTableId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const waiting = x.status === "menunggu";
  const open = waiting || x.status === "dikonfirmasi";

  async function run(to: "dikonfirmasi" | "selesai" | "dibatalkan") {
    setBusy(true);
    setError(null);
    const res = await api("setReservationStatus", { reservationId: x.id, status: to, tableId: to === "dikonfirmasi" ? (tableId ?? undefined) : undefined });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Gagal mengubah status. Coba lagi.");
    onChanged();
  }
  function cancel() {
    Alert.alert(waiting ? "Tolak reservasi?" : "Batalkan reservasi?", "Reservasi ini akan dibatalkan dan deposit yang masih terbuka ditutup.", [
      { text: "Kembali", style: "cancel" },
      { text: waiting ? "Ya, tolak" : "Ya, batalkan", style: "destructive", onPress: () => run("dibatalkan") },
    ]);
  }

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8, backgroundColor: C.white }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <Text style={T.num}>{x.code}</Text>
            <Text style={[T.body, { fontFamily: F.sansSemi }]}>{x.time.slice(0, 5).replace(":", ".")}</Text>
          </View>
          <Text style={T.small} numberOfLines={1}>
            {customerLabel(x.customer)} · {x.party_size} orang
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 }}>
            <StatusMark status={x.status} />
            {x.status !== "dibatalkan" && (isPaid(x) ? <Stamp tone="ok">Lunas</Stamp> : <Stamp tone="error">Belum bayar</Stamp>)}
          </View>
        </View>
        {x.table && <TableBadge number={x.table.number} />}
      </View>
      {open && (
        <>
          {waiting &&
            (tables.length === 0 ? (
              <Text style={[T.small, { color: C.warnTx }]}>Tidak ada meja aktif yang muat untuk tamu ini.</Text>
            ) : (
              <View style={{ gap: 6 }}>
                <Text style={[T.small, { fontFamily: F.sansMedium }]}>Meja</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {tables.map((t) => (
                    <Chip key={t.id} label={`Meja ${t.number} · ${t.capacity} orang`} selected={tableId === t.id} onPress={() => setTableId(t.id)} />
                  ))}
                </View>
              </View>
            ))}
          <ErrorText>{error}</ErrorText>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title={waiting ? "Tolak" : "Batalkan"} variant="destructive" style={{ flex: 1 }} disabled={busy} onPress={cancel} />
            <Button
              title={busy ? "Menyimpan…" : waiting ? "Konfirmasi" : "Tandai selesai"}
              style={{ flex: 1 }}
              loading={busy}
              disabled={waiting && !tableId}
              onPress={() => run(waiting ? "dikonfirmasi" : "selesai")}
            />
          </View>
        </>
      )}
    </View>
  );
}

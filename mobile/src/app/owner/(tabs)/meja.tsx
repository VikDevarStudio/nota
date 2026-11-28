import { router } from "expo-router";
import { Text } from "react-native";
import { Button, Card, ErrorText, SkeletonList } from "@/components/nota/ui";
import { supabase } from "@/lib/supabase";
import { must, useLive, type DiningTable } from "@/features/owner/data";
import { TableAddForm, TableRow } from "@/features/owner/forms";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { OwnerPage, SectionTitle } from "@/features/owner/ui";
import { F, T } from "@/theme";

/** FR-03: tables (active / reservable / capacity) + add form; link to reservations. */
export default function Meja() {
  const { r } = useMyRestaurant();
  const { data, error, refresh, refreshing, pull } = useLive(
    async () => must(await supabase.from("tables").select("id, number, capacity, active, reservable").eq("restaurant_id", r.id).order("number")) as DiningTable[],
  );
  const tables = data ?? [];
  const nextNumber = tables.reduce((m, t) => Math.max(m, t.number), 0) + 1;
  return (
    <OwnerPage title="Meja" onRefresh={pull} refreshing={refreshing} right={<Button title="Reservasi →" variant="secondary" onPress={() => router.push("/owner/reservasi")} />}>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <SkeletonList />}
      {data && tables.length === 0 ? (
        <Card style={{ gap: 4 }}>
          <Text style={[T.body, { fontFamily: F.sansSemi }]}>Belum ada meja</Text>
          <Text style={T.small}>Tambahkan meja pertamamu di bawah.</Text>
        </Card>
      ) : (
        tables.map((t) => <TableRow key={`${t.id}-${t.capacity}-${t.active}-${t.reservable}`} table={t} onChanged={refresh} />)
      )}
      <Card style={{ gap: 12 }}>
        <SectionTitle>Tambah meja</SectionTitle>
        <TableAddForm key={nextNumber} restaurant={r} nextNumber={nextNumber} onAdded={refresh} />
      </Card>
    </OwnerPage>
  );
}

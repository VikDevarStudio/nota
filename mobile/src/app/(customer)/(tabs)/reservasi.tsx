import { router } from "expo-router";
import { Text } from "react-native";
import { Button, Card, Empty, ErrorText, Loading } from "@/components/nota/ui";
import { isPaid, must, RESERVATION_SELECT, reservationLine, useLive, type Reservation } from "@/features/customer/data";
import { PaidStamp, ReservationMark, Row, Screen } from "@/features/customer/ui";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";

export default function Reservasi() {
  const uid = useSession().session?.user.id ?? "";
  const { data, error, reload } = useLive(
    `reservations-${uid}`,
    async () => {
      const rows = must(
        await supabase.from("reservations").select(RESERVATION_SELECT).eq("customer_id", uid).order("date", { ascending: false }).order("time", { ascending: false }).limit(50),
      ) as Reservation[];
      // Cancelled without a paid deposit = expired/abandoned; hidden like on the web.
      return rows.filter((r) => r.status !== "dibatalkan" || isPaid(r));
    },
    [{ table: "reservations" }, { table: "payments" }],
  );
  if (!data && !error) return <Loading />;

  return (
    <Screen edges={["top"]} onRefresh={reload}>
      <Text style={T.title} accessibilityRole="header">Reservasi</Text>
      <ErrorText>{error}</ErrorText>
      {data?.length === 0 && (
        <Empty title="Belum ada reservasi.">
          <Button title="Jelajahi restoran" onPress={() => router.navigate("/(customer)/(tabs)")} />
        </Empty>
      )}
      {data?.map((r) => (
        <Card key={r.id} onPress={() => router.push(`/(customer)/reservasi/${r.id}`)} style={{ gap: 6 }}>
          <Row left={<Text style={[T.sub, { flex: 1 }]} numberOfLines={1}>{r.restaurant?.name}</Text>} right={<ReservationMark status={r.status} />} />
          <Text style={T.small}>{reservationLine(r)}</Text>
          <Row left={<Text style={T.num}>{r.code}</Text>} right={(r.status === "menunggu" || r.status === "dikonfirmasi") && <PaidStamp paid={isPaid(r)} />} />
        </Card>
      ))}
    </Screen>
  );
}

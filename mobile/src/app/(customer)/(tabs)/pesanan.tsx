import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, Card, Empty, ErrorText, Loading } from "@/components/nota/ui";
import { isPaid, must, ORDER_SELECT, useLive, type Order } from "@/features/customer/data";
import { PaidStamp, Row, Screen, StatusMark } from "@/features/customer/ui";
import { formatJam, formatRupiah } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";

export default function Pesanan() {
  const uid = useSession().session?.user.id ?? "";
  const { data, error, reload } = useLive(
    `orders-${uid}`,
    async () => must(await supabase.from("orders").select(ORDER_SELECT).eq("customer_id", uid).order("created_at", { ascending: false }).limit(30)) as Order[],
    [{ table: "orders" }, { table: "payments" }], // RLS limits events to this user's rows
  );
  if (!data && !error) return <Loading />;

  return (
    <Screen edges={["top"]} onRefresh={reload}>
      <Text style={T.title} accessibilityRole="header">Pesanan</Text>
      <ErrorText>{error}</ErrorText>
      {data?.length === 0 && (
        <Empty title="Belum ada pesanan.">
          <Button title="Jelajahi restoran" onPress={() => router.navigate("/(customer)/(tabs)")} />
        </Empty>
      )}
      {data?.map((o) => (
        <Card key={o.id} onPress={() => router.push(`/(customer)/pesanan/${o.id}`)} style={{ gap: 6 }}>
          <Row
            left={<Text style={[T.sub, { flex: 1 }]} numberOfLines={1}>{o.restaurant?.name}</Text>}
            right={
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                {o.status !== "dibatalkan" && <PaidStamp paid={isPaid(o)} />}
                <StatusMark status={o.status} />
              </View>
            }
          />
          <Text style={T.small}>
            {o.type === "dine_in" && o.table ? <>Dine-in · Meja <Text style={T.num}>{o.table.number}</Text></> : "Bawa pulang"} · {formatJam(o.created_at)}
          </Text>
          <Row left={<Text style={T.num}>{o.code}</Text>} right={<Text style={T.num}>{formatRupiah(o.total)}</Text>} />
        </Card>
      ))}
    </Screen>
  );
}

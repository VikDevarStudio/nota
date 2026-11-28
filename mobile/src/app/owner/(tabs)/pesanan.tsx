import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Card, ErrorText, SkeletonList } from "@/components/nota/ui";
import { customerLabel, formatJam, formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { isPaid, must, ORDER_SELECT, useLive, type Order } from "@/features/owner/data";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { Chip, ChipRow, List, OrderStatusMark, OwnerPage, PayMark, Sep, TableBadge, TakeawayBadge } from "@/features/owner/ui";
import { C, F, T } from "@/theme";

const STATUS = [
  ["aktif", "Aktif"],
  ["baru", "Baru"],
  ["diproses", "Diproses"],
  ["siap", "Siap"],
  ["selesai", "Selesai"],
  ["dibatalkan", "Dibatalkan"],
  ["semua", "Semua"],
] as const;
const PAY = [
  ["semua", "Semua"],
  ["lunas", "Lunas"],
  ["belum", "Belum bayar"],
] as const;
type StatusKey = (typeof STATUS)[number][0];
type PayKey = (typeof PAY)[number][0];

const EMPTY: Record<StatusKey, string> = {
  aktif: "Belum ada pesanan aktif. Pesanan baru muncul di sini.",
  baru: "Tidak ada pesanan baru.",
  diproses: "Tidak ada pesanan yang sedang diproses.",
  siap: "Tidak ada pesanan yang siap.",
  selesai: "Belum ada pesanan selesai.",
  dibatalkan: "Tidak ada pesanan dibatalkan.",
  semua: "Belum ada pesanan.",
};

/** FR-05 / FR-14: order list filtered by status and payment state, live. */
export default function Pesanan() {
  const { r } = useMyRestaurant();
  const params = useLocalSearchParams<{ status?: string; t?: string }>();
  const [status, setStatus] = useState<StatusKey>("aktif");
  const [pay, setPay] = useState<PayKey>("semua");
  useEffect(() => {
    const s = STATUS.find(([k]) => k === params.status)?.[0];
    if (!s) return;
    setStatus(s);
    setPay("semua");
  }, [params.status, params.t]); // t: Ringkasan sends a fresh value per tap, so the same status still resets the chips

  const { data, error, refreshing, pull, refresh } = useLive(
    async () => {
      let q = supabase.from("orders").select(ORDER_SELECT).eq("restaurant_id", r.id).order("created_at", { ascending: false }).limit(100);
      if (status === "aktif") q = q.in("status", ["baru", "diproses", "siap"]);
      else if (status !== "semua") q = q.eq("status", status);
      return must(await q) as Order[];
    },
    [{ table: "orders", filter: `restaurant_id=eq.${r.id}` }, { table: "payments" }],
  );
  useEffect(() => {
    refresh();
  }, [status, refresh]);

  const orders = (data ?? []).filter((o) => pay === "semua" || (pay === "lunas") === isPaid(o));
  return (
    <OwnerPage title="Pesanan" onRefresh={pull} refreshing={refreshing}>
      <View style={{ gap: 4 }}>
        <ChipRow label="Filter status">
          {STATUS.map(([k, label]) => (
            <Chip key={k} label={label} selected={status === k} onPress={() => setStatus(k)} a11y={`Status ${label}`} />
          ))}
        </ChipRow>
        <ChipRow label="Filter pembayaran">
          {PAY.map(([k, label]) => (
            <Chip key={k} label={label} selected={pay === k} onPress={() => setPay(k)} a11y={`Pembayaran ${label}`} />
          ))}
        </ChipRow>
      </View>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <SkeletonList />}
      {data && orders.length === 0 ? (
        <Card>
          <Text style={[T.body, { fontFamily: F.sansSemi }]}>Tidak ada pesanan</Text>
          <Text style={T.small}>{EMPTY[status]}</Text>
        </Card>
      ) : (
        orders.length > 0 && (
          <List>
            {orders.map((o, i) => (
              <View key={o.id}>
                {i > 0 && <Sep />}
                <OrderRow o={o} />
              </View>
            ))}
          </List>
        )
      )}
    </OwnerPage>
  );
}

function OrderRow({ o }: { o: Order }) {
  const showPay = o.status !== "dibatalkan" || isPaid(o);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pesanan ${o.code}, ${formatRupiah(o.total)}`}
      onPress={() => router.push(`/owner/pesanan/${o.id}`)}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56, backgroundColor: pressed ? C.paper : C.white })}
    >
      {o.type === "dine_in" && o.table ? <TableBadge number={o.table.number} /> : <TakeawayBadge />}
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <Text style={T.num}>{o.code}</Text>
          <Text style={T.num}>{formatRupiah(o.total)}</Text>
        </View>
        <Text style={T.small} numberOfLines={1}>
          {customerLabel(o.customer)} · {formatJam(o.created_at)}
        </Text>
        <Text style={[T.small, { color: C.ink }]} numberOfLines={1}>
          {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 2 }}>
          <OrderStatusMark status={o.status} />
          {showPay && <PayMark payments={o.payments} />}
        </View>
      </View>
    </Pressable>
  );
}

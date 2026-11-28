import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Card, ErrorText } from "@/components/nota/ui";
import { formatRupiah } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { OpenToggle } from "@/features/owner/forms";
import { isPaid, jakartaDate, must, useLive, type Payment } from "@/features/owner/data";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { useSubscription } from "@/features/owner/subscription";
import { Icon, NavRow, OwnerPage, SectionTitle } from "@/features/owner/ui";
import { C, F, R, S, T } from "@/theme";

type TodayOrder = { status: string; total: number; items: { name: string; qty: number }[]; payments: Pick<Payment, "status">[] };

/** FR-06: today's numbers (Asia/Jakarta), active order counts, unread owner notifications. */
export default function Ringkasan() {
  const { r, reload } = useMyRestaurant();
  const { profile, session } = useSession();
  const { data, error, refreshing, pull } = useLive(
    async () => {
      const date = jakartaDate();
      const start = new Date(`${date}T00:00:00+07:00`).toISOString();
      const [active, today, resv, unread] = await Promise.all([
        supabase.from("orders").select("status").eq("restaurant_id", r.id).in("status", ["baru", "diproses", "siap"]),
        supabase.from("orders").select("status, total, items:order_items(name, qty), payments(status)").eq("restaurant_id", r.id).gte("created_at", start).limit(1000),
        supabase.from("reservations").select("id", { count: "exact", head: true }).eq("restaurant_id", r.id).eq("date", date).in("status", ["menunggu", "dikonfirmasi"]),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", session!.user.id).eq("read", false).like("link", "/owner%"),
      ]);
      const live = (must(today) as TodayOrder[]).filter((o) => o.status !== "dibatalkan");
      const qty = new Map<string, number>();
      for (const o of live) for (const i of o.items) qty.set(i.name, (qty.get(i.name) ?? 0) + i.qty);
      const counts = (must(active) as { status: string }[]).reduce<Record<string, number>>((m, o) => ((m[o.status] = (m[o.status] ?? 0) + 1), m), {});
      return {
        counts,
        ordersToday: live.length,
        revenueToday: live.filter(isPaid).reduce((s, o) => s + o.total, 0),
        topItems: [...qty].map(([name, q]) => ({ name, qty: q })).sort((a, b) => b.qty - a.qty).slice(0, 5),
        reservationsToday: resv.count ?? 0,
        unread: unread.count ?? 0,
      };
    },
    [{ table: "orders", filter: `restaurant_id=eq.${r.id}` }, { table: "reservations", filter: `restaurant_id=eq.${r.id}` }, { table: "notifications", filter: `user_id=eq.${session?.user.id}` }],
  );
  const { data: sub } = useSubscription();
  const baru = data?.counts.baru ?? 0;
  const goOrders = (status: string) => router.navigate({ pathname: "/owner/pesanan", params: { status, t: String(Date.now()) } });

  return (
    <OwnerPage onRefresh={pull} refreshing={refreshing}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={T.small}>Halo, {profile?.full_name ?? session?.user.email}</Text>
          <Text accessibilityRole="header" style={T.title}>
            {r.name}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={data?.unread ? "Notifikasi, ada yang belum dibaca" : "Notifikasi"}
          onPress={() => router.push("/owner/notifikasi")}
          style={({ pressed }) => ({ width: 48, height: 48, borderRadius: R.pill, backgroundColor: C.white, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.8 : 1, ...S.l1 })}
        >
          <Icon ios="bell" md="notifications" color={C.ink} />
          {!!data?.unread && <View style={{ position: "absolute", top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: C.cobalt, borderWidth: 2, borderColor: C.white }} />}
        </Pressable>
      </View>
      <ErrorText>{error}</ErrorText>
      {sub && sub.state !== "belum" && (sub.state === "berakhir" || sub.daysLeft <= 3) && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/owner/langganan")}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: R.panel, backgroundColor: sub.state === "berakhir" ? C.errTint : C.hlTint, opacity: pressed ? 0.85 : 1 })}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[T.body, { fontFamily: F.sansSemi, color: sub.state === "berakhir" ? C.errTx : C.warnTx }]}>
              {sub.state === "berakhir" ? "Langganan berakhir" : sub.state === "trial" ? "Masa coba hampir habis" : "Langganan hampir habis"}
            </Text>
            <Text style={[T.small, { color: sub.state === "berakhir" ? C.errTx : C.warnTx }]}>
              {sub.state === "berakhir" ? "Restoran tidak menerima pesanan. Perpanjang Rp 249.000." : `Sisa ${sub.daysLeft} hari. Perpanjang Rp 249.000 agar tetap menerima pesanan.`}
            </Text>
          </View>
          <Icon ios="chevron.right" md="chevron_right" size={18} color={sub.state === "berakhir" ? C.errTx : C.warnTx} />
        </Pressable>
      )}

      <Card style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={() => goOrders("baru")} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 }}>
          <View style={{ width: 48, height: 48, borderRadius: R.badge, backgroundColor: C.hl, alignItems: "center", justifyContent: "center" }}>
            <Text style={[T.section, { fontVariant: ["tabular-nums"] }]}>{baru}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[T.body, { fontFamily: F.sansSemi }]}>Perlu tindakan</Text>
            <Text style={T.small}>{baru > 0 ? "Pesanan baru menunggu diterima" : "Tidak ada pesanan baru"}</Text>
          </View>
          <Icon ios="chevron.right" md="chevron_right" size={18} />
        </Pressable>
        <View style={{ flexDirection: "row", gap: 12, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
          {(["diproses", "siap"] as const).map((s) => (
            <Pressable
              key={s}
              accessibilityRole="button"
              accessibilityLabel={`${s === "diproses" ? "Diproses" : "Siap"}: ${data?.counts[s] ?? 0}`}
              onPress={() => goOrders(s)}
              style={{ flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
            >
              <Text style={T.small}>{s === "diproses" ? "Diproses" : "Siap"}</Text>
              <Text style={T.section}>{data?.counts[s] ?? 0}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <View style={{ flexDirection: "row", gap: 12 }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <Text style={T.small}>Pesanan hari ini</Text>
          <Text style={T.title}>{data?.ordersToday ?? 0}</Text>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <Text style={T.small}>Omzet hari ini</Text>
          <Text style={[T.num, { fontSize: 18 }]} adjustsFontSizeToFit numberOfLines={1}>
            {formatRupiah(data?.revenueToday ?? 0)}
          </Text>
        </Card>
      </View>

      <View style={{ borderRadius: R.panel, overflow: "hidden", ...S.l1 }}>
        <NavRow title="Reservasi hari ini" onPress={() => router.push("/owner/reservasi")} right={<Text style={T.section}>{data?.reservationsToday ?? 0}</Text>} />
      </View>

      <Card style={{ gap: 12 }}>
        <SectionTitle>Menu terlaris hari ini</SectionTitle>
        {data?.topItems.length ? (
          data.topItems.map((i) => (
            <View key={i.name} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text style={[T.body, { flex: 1 }]} numberOfLines={1}>
                {i.name}
              </Text>
              <Text style={T.small}>{i.qty} porsi</Text>
            </View>
          ))
        ) : (
          <Text style={T.small}>Belum ada pesanan hari ini</Text>
        )}
      </Card>

      <OpenToggle key={String(r.is_open)} restaurant={r} onChanged={reload} />
    </OwnerPage>
  );
}

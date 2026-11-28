import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Card, ErrorText, SkeletonList } from "@/components/nota/ui";
import { formatJam } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { must, useLive, type Notification } from "@/features/owner/data";
import { Icon, List, OwnerPage, Sep } from "@/features/owner/ui";
import { C, F, T } from "@/theme";

function iconFor(title: string): [string, string] {
  const t = title.toLowerCase();
  if (t.includes("pesanan")) return ["receipt", "receipt_long"];
  if (t.includes("pembayaran")) return ["creditcard", "credit_card"];
  if (t.includes("reservasi")) return ["calendar", "calendar_month"];
  if (t.includes("langganan")) return ["creditcard", "credit_card"];
  return ["bell", "notifications"];
}

/** Web links ("/owner/pesanan/<id>", "/owner/reservasi", "/owner/meja", "/owner/langganan") match the app routes 1:1. */
function routeFor(link: string) {
  return /^\/owner\/(pesanan(\/[0-9a-f-]{36})?|reservasi|meja|menu|langganan)$/.test(link) ? link : null;
}

/** FR-11: owner notifications (links starting with /owner); RLS + column grant allow updating only `read`. */
export default function Notifikasi() {
  const { session } = useSession();
  const uid = session!.user.id;
  const [marking, setMarking] = useState(false);
  const { data, error, refresh, refreshing, pull } = useLive(
    async () =>
      must(await supabase.from("notifications").select("*").eq("user_id", uid).like("link", "/owner%").order("created_at", { ascending: false }).limit(50)) as Notification[],
    [{ table: "notifications", filter: `user_id=eq.${uid}` }],
  );
  const items = data ?? [];

  async function open(n: Notification) {
    if (!n.read) await supabase.from("notifications").update({ read: true }).eq("id", n.id).eq("user_id", uid);
    const to = n.link && routeFor(n.link);
    if (to) router.push(to as Href); // validated by routeFor
    else refresh();
  }
  async function markAll() {
    setMarking(true);
    await supabase.from("notifications").update({ read: true }).eq("user_id", uid).eq("read", false).like("link", "/owner%");
    setMarking(false);
    refresh();
  }

  return (
    <OwnerPage
      header
      onRefresh={pull}
      refreshing={refreshing}
      right={
        <Pressable accessibilityRole="button" disabled={marking || !items.some((n) => !n.read)} onPress={markAll} style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 4 }}>
          {({ pressed }) => (
            <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: items.some((n) => !n.read) ? C.cobalt : C.lineUi, opacity: pressed ? 0.7 : 1 }}>Tandai semua dibaca</Text>
          )}
        </Pressable>
      }
    >
      <ErrorText>{error}</ErrorText>
      {!data && !error && <SkeletonList />}
      {data && items.length === 0 ? (
        <Card>
          <Text style={[T.body, { fontFamily: F.sansSemi }]}>Belum ada notifikasi</Text>
          <Text style={T.small}>Pesanan dan pembayaran baru akan muncul di sini.</Text>
        </Card>
      ) : (
        items.length > 0 && (
          <List>
            {items.map((n, i) => {
              const [ios, md] = iconFor(n.title);
              return (
                <View key={n.id}>
                  {i > 0 && <Sep />}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${n.title}${n.read ? "" : ", belum dibaca"}`}
                    onPress={() => open(n)}
                    style={({ pressed }) => ({ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56, backgroundColor: pressed ? C.paper : C.white })}
                  >
                    <Icon ios={ios as never} md={md} color={C.ink} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[T.body, { fontFamily: F.sansSemi }]}>{n.title}</Text>
                      {n.body && <Text style={T.small}>{n.body}</Text>}
                    </View>
                    <View style={{ alignItems: "flex-end", gap: 6 }}>
                      <Text style={[T.small, { color: C.ink3 }]}>{formatJam(n.created_at)}</Text>
                      {!n.read && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.cobalt }} />}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </List>
        )
      )}
    </OwnerPage>
  );
}

import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ErrorText, Loading } from "@/components/nota/ui";
import { must, useLive } from "@/features/customer/data";
import { Row, Screen, TextButton } from "@/features/customer/ui";
import { formatJam } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { C, F, R, S, T } from "@/theme";

type Notif = { id: string; title: string; body: string | null; link: string | null; read: boolean; created_at: string };

const CUSTOMER_LINK = /^\/(pesanan|reservasi)\/[^/?#]+$/;

export default function Notifikasi() {
  const uid = useSession().session?.user.id ?? "";
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const { data, error, reload } = useLive(
    `notif-${uid}`,
    async () =>
      must(await supabase.from("notifications").select("*").eq("user_id", uid).not("link", "like", "/owner%").order("created_at", { ascending: false }).limit(50)) as Notif[],
    [{ table: "notifications", filter: `user_id=eq.${uid}` }],
  );
  if (!data && !error) return <Loading />;

  const isRead = (n: Notif) => n.read || readIds.has(n.id);
  const unread = (data ?? []).filter((n) => !isRead(n)).length;

  async function open(n: Notif) {
    if (!isRead(n)) {
      setReadIds((s) => new Set(s).add(n.id));
      supabase.from("notifications").update({ read: true }).eq("id", n.id).then(() => {});
    }
    if (n.link && CUSTOMER_LINK.test(n.link)) router.push(`/(customer)${n.link}` as never);
  }

  async function readAll() {
    setReadIds(new Set((data ?? []).map((n) => n.id)));
    await supabase.from("notifications").update({ read: true }).eq("user_id", uid).eq("read", false).not("link", "like", "/owner%");
    reload();
  }

  return (
    <Screen edges={["top"]} onRefresh={reload}>
      <Row left={<Text style={T.title} accessibilityRole="header">Notifikasi</Text>} right={unread > 0 && <TextButton title="Tandai semua dibaca" onPress={readAll} />} />
      <ErrorText>{error}</ErrorText>
      {data?.length === 0 ? (
        <Text style={[T.body, { color: C.ink2 }]}>Belum ada notifikasi.</Text>
      ) : (
        <View style={{ backgroundColor: C.white, borderRadius: R.ticket, overflow: "hidden", ...S.l1 }}>
          {data?.map((n, i) => (
            <Pressable
              key={n.id}
              accessibilityRole="button"
              accessibilityLabel={`${n.title}${n.body ? `. ${n.body}` : ""}${isRead(n) ? "" : ". Belum dibaca"}`}
              onPress={() => open(n)}
              style={({ pressed }) => ({ minHeight: 56, flexDirection: "row", gap: 12, padding: 16, borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.sheet : C.white })}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[T.body, { fontFamily: F.sansSemi }]}>{n.title}</Text>
                {n.body && <Text style={T.small}>{n.body}</Text>}
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start" }}>
                <Text style={[T.small, { color: C.ink3 }]}>{formatJam(n.created_at)}</Text>
                {!isRead(n) && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.cobalt }} />}
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

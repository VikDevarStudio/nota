import { photoUri } from "@/lib/api";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Card, ErrorText, Loading, Pill } from "@/components/nota/ui";
import { CARD, hoursLabel, must, useLive, type RestaurantCard } from "@/features/customer/data";
import { Screen } from "@/features/customer/ui";
import { supabase } from "@/lib/supabase";
import { C, F, R, T } from "@/theme";

export default function Jelajah() {
  const { data, error, reload } = useLive(
    "restaurants",
    async () => must(await supabase.from("restaurants").select(CARD).order("is_open", { ascending: false }).order("name")) as RestaurantCard[],
    [{ table: "restaurants" }],
  );
  if (!data && !error) return <Loading />;

  return (
    <Screen edges={["top"]} onRefresh={reload}>
      <Text style={T.title} accessibilityRole="header">Jelajah</Text>
      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Cari restoran atau menu"
        onPress={() => router.push("/cari")}
        style={{ minHeight: 48, borderRadius: R.panel, borderWidth: 1.5, borderColor: C.lineUi, backgroundColor: C.white, paddingHorizontal: 16, justifyContent: "center" }}
      >
        <Text style={[T.lead, { color: C.ink3 }]}>Cari restoran atau menu</Text>
      </Pressable>
      <ErrorText>{error}</ErrorText>
      {data?.length === 0 && <Text style={[T.body, { color: C.ink2 }]}>Belum ada restoran yang terdaftar.</Text>}
      {data?.map((r) => (
        <Card key={r.id} onPress={() => router.push(`/restoran/${r.slug}`)} style={{ padding: 0, overflow: "hidden", opacity: r.is_open ? 1 : 0.7 }}>
          {r.photo_url && <Image source={photoUri(r.photo_url)} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: C.sheet }} contentFit="cover" accessibilityLabel={r.name} />}
          <View style={{ padding: 16, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={T.sub}>{r.name}</Text>
              <Text style={T.small}>{[r.cuisine, r.address].filter(Boolean).join(" · ")}</Text>
              {r.is_open && <Text style={[T.caption, { fontFamily: F.sansMedium, color: C.ok }]}>{hoursLabel(r.opening_hours, r.is_open)}</Text>}
            </View>
            {r.is_open ? <Pill tone="ok">Buka</Pill> : <Pill>Tutup</Pill>}
          </View>
        </Card>
      ))}
    </Screen>
  );
}

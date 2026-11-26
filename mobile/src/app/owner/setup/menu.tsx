import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, Card, ErrorText } from "@/components/nota/ui";
import { formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { CategoryAdd, ItemForm } from "@/features/owner/forms";
import { must, useLive, type Category, type MenuItem } from "@/features/owner/data";
import { Thumb } from "@/features/owner/photo";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { List, OwnerPage, SectionTitle, Sep, SetupHeader } from "@/features/owner/ui";
import { C, F, R, T } from "@/theme";

export default function SetupMenu() {
  const { r } = useMyRestaurant();
  const { data, error, refresh } = useLive(async () => {
    const [cats, items] = await Promise.all([
      supabase.from("categories").select("id, name, sort").eq("restaurant_id", r.id).order("sort"),
      supabase.from("menu_items").select("*").eq("restaurant_id", r.id).order("sort"),
    ]);
    return { categories: must(cats) as Category[], items: must(items) as MenuItem[] };
  });
  const categories = data?.categories ?? [];
  const items = data?.items ?? [];
  return (
    <OwnerPage>
      <SetupHeader step={2} title="Menu restoran" />
      <ErrorText>{error}</ErrorText>
      <Card style={{ gap: 12 }}>
        <SectionTitle>Kategori</SectionTitle>
        {categories.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {categories.map((c) => (
              <Text key={c.id} style={{ backgroundColor: C.sheet, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 6, fontFamily: F.sansMedium, fontSize: 13, color: C.ink }}>
                {c.name}
              </Text>
            ))}
          </View>
        )}
        <CategoryAdd restaurantId={r.id} onAdded={refresh} />
      </Card>
      <Card style={{ gap: 12 }}>
        <SectionTitle>Tambah menu</SectionTitle>
        <ItemForm restaurant={r} categories={categories} quick onSaved={refresh} />
      </Card>
      {items.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle>{`Menu yang sudah ditambah (${items.length})`}</SectionTitle>
          <List>
            {items.map((i, idx) => (
              <View key={i.id}>
                {idx > 0 && <Sep />}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8, minHeight: 56 }}>
                  <Thumb url={i.photo_url} />
                  <View style={{ flex: 1 }}>
                    <Text style={[T.body, { fontFamily: F.sansMedium }]} numberOfLines={1}>
                      {i.name}
                    </Text>
                    <Text style={T.num}>{formatRupiah(i.price)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </List>
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button title="Kembali" variant="secondary" style={{ flex: 1 }} onPress={() => router.replace("/owner/setup/profil")} />
        <Button title="Lanjut" style={{ flex: 1 }} disabled={items.length === 0} onPress={() => router.push("/owner/setup/meja")} />
      </View>
    </OwnerPage>
  );
}

import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, Card, ErrorText, SkeletonList } from "@/components/nota/ui";
import { MenuRow } from "@/features/owner/forms";
import { loadMenu, useLive, type MenuItem } from "@/features/owner/data";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { List, OwnerPage, SectionTitle, Sep } from "@/features/owner/ui";
import { F, T } from "@/theme";

function Section({ title, items }: { title: string; items: MenuItem[] }) {
  return (
    <View style={{ gap: 8 }}>
      <SectionTitle count={items.length}>{title}</SectionTitle>
      <List>
        {items.map((i, idx) => (
          <View key={`${i.id}-${i.is_available}`}>
            {idx > 0 && <Sep />}
            <MenuRow item={i} onOpen={() => router.push(`/owner/menu/item/${i.id}`)} />
          </View>
        ))}
      </List>
    </View>
  );
}

/** FR-02 / FR-04: menu grouped by category with HABIS switch per item. */
export default function Menu() {
  const { r } = useMyRestaurant();
  const { data, error, refreshing, pull } = useLive(() => loadMenu(r.id));
  const cats = data?.categories ?? [];
  const items = data?.items ?? [];
  const uncategorised = items.filter((i) => !cats.some((c) => c.id === i.category_id));
  return (
    <OwnerPage title="Menu" onRefresh={pull} refreshing={refreshing}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button title="Kelola kategori" variant="secondary" style={{ flex: 1 }} onPress={() => router.push("/owner/menu/kategori")} />
        <Button title="+ Tambah menu" style={{ flex: 1 }} onPress={() => router.push("/owner/menu/item/baru")} />
      </View>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <SkeletonList />}
      {data && items.length === 0 ? (
        <Card style={{ gap: 4 }}>
          <Text style={[T.body, { fontFamily: F.sansSemi }]}>Belum ada menu</Text>
          <Text style={T.small}>Tambahkan menu pertamamu supaya pelanggan bisa memesan.</Text>
        </Card>
      ) : (
        <>
          {cats.map((c) => {
            const list = items.filter((i) => i.category_id === c.id);
            return list.length > 0 ? <Section key={c.id} title={c.name} items={list} /> : null;
          })}
          {uncategorised.length > 0 && <Section title="Tanpa kategori" items={uncategorised} />}
        </>
      )}
    </OwnerPage>
  );
}

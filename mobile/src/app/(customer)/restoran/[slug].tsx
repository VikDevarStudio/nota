import { photoUri } from "@/lib/api";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Empty, ErrorText, Loading, Pill, Stamp } from "@/components/nota/ui";
import { cartActions, cartCount, cartTotal, useCart, type CartRestaurant } from "@/features/customer/cart";
import { CARD, hoursLabel, must, useLive, useRealtime, type MenuItem, type RestaurantCard } from "@/features/customer/data";
import { Chip, Stepper } from "@/features/customer/ui";
import { formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { C, F, R, S, T } from "@/theme";

type Detail = RestaurantCard & { categories: { id: string; name: string }[]; items: MenuItem[] };

async function load(slug: string): Promise<Detail | null> {
  const r = must(await supabase.from("restaurants").select(CARD).eq("slug", slug).maybeSingle()) as RestaurantCard | null;
  if (!r) return null;
  const [cats, items] = await Promise.all([
    supabase.from("categories").select("id, name, sort").eq("restaurant_id", r.id).order("sort"),
    supabase.from("menu_items").select("id, name, description, price, photo_url, is_available, category_id, sort").eq("restaurant_id", r.id).order("sort"),
  ]);
  return { ...r, categories: must(cats) ?? [], items: must(items) ?? [] };
}

function AddButton({ restaurant, item, closed }: { restaurant: CartRestaurant; item: MenuItem; closed: boolean }) {
  const cart = useCart();
  const qty = cart?.restaurant.id === restaurant.id ? (cart.lines[item.id]?.qty ?? 0) : 0;
  const line = { menuItemId: item.id, name: item.name, price: item.price, photo: item.photo_url };

  if (qty > 0) return <Stepper value={qty} label={`Jumlah ${item.name}`} onChange={(v) => cartActions.setQty(item.id, v)} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={closed ? `Tambah ${item.name} (restoran tutup)` : `Tambah ${item.name}`}
      accessibilityState={{ disabled: closed }}
      disabled={closed}
      onPress={() => {
        if (cartActions.add(restaurant, line) === "conflict")
          Alert.alert("Ganti keranjang?", `Keranjangmu berisi pesanan dari restoran lain. Mulai keranjang baru dari ${restaurant.name}?`, [
            { text: "Kembali", style: "cancel" },
            { text: "Ganti keranjang", onPress: () => cartActions.replaceWith(restaurant, line) },
          ]);
      }}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: closed ? C.sheet : C.ink, opacity: pressed ? 0.8 : 1 })}
    >
      <Text style={{ fontFamily: F.sansSemi, fontSize: 24, lineHeight: 28, color: closed ? C.lineUi : C.white }}>+</Text>
    </Pressable>
  );
}

function MenuRow({ item, restaurant, closed }: { item: MenuItem; restaurant: CartRestaurant; closed: boolean }) {
  const ok = item.is_available;
  return (
    <View style={{ flexDirection: "row", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
      <View style={{ width: 72, height: 72, borderRadius: R.badge, backgroundColor: C.sheet, overflow: "hidden", opacity: ok ? 1 : 0.6 }}>
        {item.photo_url && <Image source={photoUri(item.photo_url)} style={{ flex: 1 }} contentFit="cover" />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <Text style={[T.sub, { flex: 1, color: ok ? C.ink : C.ink3 }]}>{item.name}</Text>
          {!ok && <Stamp tone="error">Habis</Stamp>}
        </View>
        {item.description && <Text style={T.small} numberOfLines={2}>{item.description}</Text>}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4, minHeight: 48 }}>
          <Text style={[T.num, { color: ok ? C.ink : C.ink3 }]}>{formatRupiah(item.price)}</Text>
          {ok && <AddButton restaurant={restaurant} item={item} closed={closed} />}
        </View>
      </View>
    </View>
  );
}

export default function Restoran() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const scroll = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<string, number>>({});
  const barH = useRef(0);
  const [active, setActive] = useState<string | null>(null);
  const { data: r, error, reload } = useLive(`resto-${slug}`, () => load(slug));
  // Open/closed and HABIS flip live while the customer is browsing.
  useRealtime(r ? [{ table: "restaurants", filter: `id=eq.${r.id}` }, { table: "menu_items", filter: `restaurant_id=eq.${r.id}` }] : [], reload);
  if (r === undefined && !error) return <Loading />;
  if (!r)
    return (
      <View style={{ flex: 1, padding: 16, backgroundColor: C.paper }}>
        <ErrorText>{error}</ErrorText>
        {!error && <Empty title="Restoran tidak ditemukan."><Button title="Kembali" onPress={() => router.back()} /></Empty>}
      </View>
    );

  const closed = !r.is_open;
  const known = new Set(r.categories.map((c) => c.id));
  const sections = r.categories
    .map((c) => ({ id: c.id, name: c.name, items: r.items.filter((i) => i.category_id === c.id) }))
    .concat([{ id: "lainnya", name: "Lainnya", items: r.items.filter((i) => !i.category_id || !known.has(i.category_id)) }])
    .filter((s) => s.items.length > 0);
  const restaurant = { id: r.id, slug: r.slug, name: r.name };
  const count = cart?.restaurant.id === r.id ? cartCount(cart) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <Stack.Screen options={{ title: r.name }} />
      <ScrollView ref={scroll} stickyHeaderIndices={sections.length > 1 ? [2] : undefined} contentContainerStyle={{ paddingBottom: count ? 104 + insets.bottom : 32 + insets.bottom }}>
        <View style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: C.sheet }}>
          {r.photo_url && <Image source={photoUri(r.photo_url)} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={r.name} />}
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
            <Text style={[T.title, { flex: 1 }]} accessibilityRole="header">{r.name}</Text>
            {closed ? <Pill>Tutup</Pill> : <Pill tone="ok">Buka</Pill>}
          </View>
          <Text style={T.small}>{[r.cuisine, r.address].filter(Boolean).join(" · ")}</Text>
          {!closed && <Text style={[T.caption, { fontFamily: F.sansMedium, color: C.ok }]}>{hoursLabel(r.opening_hours, r.is_open)}</Text>}
          {closed && (
            <Text accessibilityRole="alert" style={[T.small, { fontFamily: F.sansSemi, color: C.warnTx, backgroundColor: C.hlTint, borderRadius: R.panel, paddingHorizontal: 16, paddingVertical: 12, overflow: "hidden" }]}>
              Restoran sedang tutup
            </Text>
          )}
          <Button title="Reservasi meja" variant="secondary" onPress={() => router.push(`/reservasi/baru?r=${r.slug}`)} />
        </View>
        {sections.length > 1 ? (
          <View onLayout={(e) => (barH.current = e.nativeEvent.layout.height)} style={{ backgroundColor: C.paper, paddingVertical: 8 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} accessibilityLabel="Kategori menu">
              {sections.map((s) => (
                <Chip
                  key={s.id}
                  label={s.name}
                  selected={(active ?? sections[0].id) === s.id}
                  onPress={() => {
                    setActive(s.id);
                    scroll.current?.scrollTo({ y: (offsets.current[s.id] ?? 0) - barH.current });
                  }}
                />
              ))}
            </ScrollView>
          </View>
        ) : (
          <View />
        )}
        {sections.length === 0 && <Text style={[T.body, { color: C.ink2, paddingHorizontal: 16 }]}>Menu belum tersedia.</Text>}
        {sections.map((s) => (
          <View key={s.id} onLayout={(e) => (offsets.current[s.id] = e.nativeEvent.layout.y)} style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            <Text style={T.section} accessibilityRole="header">{s.name}</Text>
            {s.items.map((i) => (
              <MenuRow key={i.id} item={i} restaurant={restaurant} closed={closed} />
            ))}
          </View>
        ))}
      </ScrollView>
      {count > 0 && (
        <View style={{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Lihat keranjang, ${count} item, ${formatRupiah(cartTotal(cart))}`}
            onPress={() => router.push("/keranjang")}
            style={({ pressed }) => ({ height: 56, borderRadius: R.pill, backgroundColor: C.ink, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", opacity: pressed ? 0.9 : 1, ...S.l2 })}
          >
            <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: C.white }}>Lihat keranjang · {count} item</Text>
            <Text style={[T.num, { color: C.white }]}>{formatRupiah(cartTotal(cart))}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

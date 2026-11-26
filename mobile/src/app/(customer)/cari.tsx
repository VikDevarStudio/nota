import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ErrorText, Field, Pill, Stamp } from "@/components/nota/ui";
import { CARD, type MenuItem, type RestaurantCard } from "@/features/customer/data";
import { Screen } from "@/features/customer/ui";
import { formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { C, R, S, T } from "@/theme";

type Result = { restaurants: RestaurantCard[]; items: (MenuItem & { restaurant: { name: string; slug: string } })[] };

function ResultRow({ title, sub, right, onPress }: { title: string; sub: string; right: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: R.panel, backgroundColor: pressed ? C.sheet : C.white, ...S.l1 })}
    >
      <View style={{ flex: 1 }}>
        <Text style={T.sub} numberOfLines={1}>{title}</Text>
        <Text style={T.small} numberOfLines={1}>{sub}</Text>
      </View>
      {right}
    </Pressable>
  );
}

export default function Cari() {
  const [value, setValue] = useState("");
  const [res, setRes] = useState<{ q: string; data: Result | null; error?: string } | null>(null);
  const q = value.trim().slice(0, 60).replace(/[%_,()]/g, " ").trim();

  // Debounced search over restaurant name/cuisine and menu names (same queries as the web).
  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    const t = setTimeout(async () => {
      const p = `%${q}%`;
      const [r, i] = await Promise.all([
        supabase.from("restaurants").select(CARD).or(`name.ilike.${p},cuisine.ilike.${p}`).order("name").limit(20),
        supabase.from("menu_items").select("id, name, description, price, photo_url, is_available, category_id, sort, restaurant:restaurants!inner(name, slug)").ilike("name", p).order("name").limit(30),
      ]);
      if (!live) return;
      if (r.error || i.error) setRes({ q, data: null, error: "Pencarian gagal. Coba lagi." });
      else setRes({ q, data: { restaurants: r.data ?? [], items: i.data ?? [] } as unknown as Result });
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const data = res?.q === q ? res.data : null;
  return (
    <Screen>
      <Field label="Cari restoran atau menu" value={value} onChangeText={setValue} maxLength={60} placeholder="Cari restoran atau menu" autoFocus returnKeyType="search" />
      {q.length < 2 ? (
        <Text style={[T.body, { color: C.ink2 }]}>Ketik minimal 2 huruf untuk mencari restoran atau menu.</Text>
      ) : res?.q === q && res.error ? (
        <ErrorText>{res.error}</ErrorText>
      ) : !data ? (
        <Text style={T.small}>Mencari…</Text>
      ) : data.restaurants.length === 0 && data.items.length === 0 ? (
        <Text style={[T.body, { color: C.ink2 }]}>Tidak ada hasil untuk “{q}”. Coba kata lain.</Text>
      ) : (
        <>
          {data.restaurants.length > 0 && (
            <View style={{ gap: 8 }}>
              <Text style={T.section} accessibilityRole="header">Restoran</Text>
              {data.restaurants.map((r) => (
                <ResultRow
                  key={r.id}
                  title={r.name}
                  sub={[r.cuisine, r.address].filter(Boolean).join(" · ")}
                  right={r.is_open ? <Pill tone="ok">Buka</Pill> : <Pill>Tutup</Pill>}
                  onPress={() => router.push(`/restoran/${r.slug}`)}
                />
              ))}
            </View>
          )}
          {data.items.length > 0 && (
            <View style={{ gap: 8 }}>
              <Text style={T.section} accessibilityRole="header">Menu</Text>
              {data.items.map((m) => (
                <ResultRow
                  key={m.id}
                  title={m.name}
                  sub={m.restaurant.name}
                  right={m.is_available ? <Text style={T.num}>{formatRupiah(m.price)}</Text> : <Stamp tone="error">Habis</Stamp>}
                  onPress={() => router.push(`/restoran/${m.restaurant.slug}`)}
                />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

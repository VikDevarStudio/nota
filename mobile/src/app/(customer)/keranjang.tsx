import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button, Empty, ErrorText, Field } from "@/components/nota/ui";
import { cartActions, cartTotal, useCart } from "@/features/customer/cart";
import { useLive } from "@/features/customer/data";
import { Footer, PickerSheet, Screen, Section, Segmented, Stepper, TearLine, Ticket, TotalRow } from "@/features/customer/ui";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";

type TableRow = { id: string; number: number; capacity: number; active: boolean };

export default function Keranjang() {
  const cart = useCart();
  const rid = cart?.restaurant.id ?? "";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: tables, error: tablesError, reload } = useLive(
    `tables-${rid}`,
    async () => {
      if (!rid) return [];
      const { data, error } = await supabase.from("tables").select("id, number, capacity, active").eq("restaurant_id", rid).order("number");
      if (error) throw error;
      return (data ?? []) as TableRow[];
    },
    rid ? [{ table: "tables", filter: `restaurant_id=eq.${rid}` }] : [],
  );

  const lines = cart ? Object.values(cart.lines) : [];
  if (!cart || lines.length === 0) {
    return (
      <Screen>
        <Empty title="Keranjangmu masih kosong">
          <Text style={T.small}>Pilih menu dulu, nanti muncul di sini.</Text>
          <Button
            title={cart ? `Kembali ke ${cart.restaurant.name}` : "Jelajahi restoran"}
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(customer)/(tabs)"))}
          />
        </Empty>
      </Screen>
    );
  }

  const tableOk = cart.type === "bawa_pulang" || Boolean(tables?.find((t) => t.id === cart.tableId && t.active));

  async function submit() {
    if (!cart || !tableOk || pending) return;
    setError(null);
    setPending(true);
    const res = await api<{ orderId: string }>("placeOrder", {
      restaurantId: cart.restaurant.id,
      type: cart.type,
      tableId: cart.type === "dine_in" ? cart.tableId : null,
      note: cart.note,
      items: lines.map((l) => ({ menuItemId: l.menuItemId, qty: l.qty })),
    });
    setPending(false);
    if (!res.ok) return setError(res.error);
    cartActions.clear();
    router.replace(`/(customer)/pesanan/${res.orderId}`);
  }

  return (
    <Screen
      onRefresh={reload}
      footer={
        <Footer>
          <ErrorText>{error}</ErrorText>
          {cart.type === "dine_in" && !tableOk && <Text style={T.small}>Pilih nomor meja dulu.</Text>}
          <Text style={T.small}>Pembayaran dipilih setelah pesanan dibuat</Text>
          <Button title={pending ? "Memesan..." : "Pesan sekarang"} loading={pending} disabled={!tableOk} onPress={submit} />
        </Footer>
      }
    >
      <Text style={T.sub}>{cart.restaurant.name}</Text>
      <Segmented
        label="Cara makan"
        value={cart.type}
        onChange={cartActions.setType}
        options={[
          { value: "dine_in", label: "Dine-in" },
          { value: "bawa_pulang", label: "Bawa pulang" },
        ]}
      />
      {cart.type === "dine_in" && (
        <View style={{ gap: 12 }}>
          <Text style={T.section} accessibilityRole="header">Nomor meja</Text>
          {tablesError && <ErrorText>Daftar meja gagal dimuat. Tarik ke bawah untuk coba lagi.</ErrorText>}
          {!tablesError && !tables && <Text style={T.small}>Memuat meja...</Text>}
          {tables?.length === 0 && <Text style={T.small}>Restoran ini belum menambahkan meja.</Text>}
          {!!tables?.length && (
            <PickerSheet
              label="Pilih meja"
              placeholder="Pilih nomor meja"
              mono
              value={cart.tableId}
              onChange={(id) => {
                const t = tables.find((x) => x.id === id);
                if (t) cartActions.setTable(t.id, t.number);
              }}
              groups={[{ options: tables.map((t) => ({ value: t.id, label: `Meja ${t.number}`, hint: t.active ? `${t.capacity} orang` : "Tidak tersedia", disabled: !t.active })) }]}
            />
          )}
        </View>
      )}
      <Ticket>
        <Section style={{ gap: 16 }}>
          {lines.map((l) => (
            <View key={l.menuItemId} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={T.sub}>{l.name}</Text>
                <Text style={[T.num, { fontSize: 13, color: T.small.color }]}>{formatRupiah(l.price * l.qty)}</Text>
              </View>
              <Stepper value={l.qty} label={`Jumlah ${l.name}`} onChange={(v) => cartActions.setQty(l.menuItemId, v)} />
            </View>
          ))}
        </Section>
        <TearLine />
        <Section>
          <TotalRow amount={cartTotal(cart)} />
        </Section>
      </Ticket>
      <Field label="Catatan untuk dapur" maxLength={200} value={cart.note} onChangeText={cartActions.setNote} placeholder="Contoh: tanpa sambal" />
    </Screen>
  );
}

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { Button, Empty, ErrorText, Loading } from "@/components/nota/ui";
import * as A from "@/features/owner/actions";
import { loadMenu, useLive } from "@/features/owner/data";
import { ItemForm } from "@/features/owner/forms";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { OwnerPage } from "@/features/owner/ui";

/** Add ("baru") or edit a menu item. ItemForm keeps its own state, so focus refetches don't reset typing. */
export default function MenuItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { r } = useMyRestaurant();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { data, error } = useLive(() => loadMenu(r.id));
  const item = id === "baru" ? undefined : data?.items.find((i) => i.id === id);

  if (!data)
    return error ? (
      <OwnerPage header>
        <ErrorText>{error}</ErrorText>
      </OwnerPage>
    ) : (
      <Loading />
    );
  if (id !== "baru" && !item)
    return (
      <OwnerPage header>
        <Empty title="Menu tidak ditemukan." />
      </OwnerPage>
    );

  function remove() {
    Alert.alert("Hapus menu?", `${item!.name} akan dihapus dari menu. Ini tidak bisa dibatalkan.`, [
      { text: "Kembali", style: "cancel" },
      {
        text: "Hapus menu",
        style: "destructive",
        onPress: async () => {
          const res = await A.deleteMenuItem(item!.id);
          if (res.ok) router.back();
          else setDeleteError(res.error);
        },
      },
    ]);
  }

  return (
    <OwnerPage header>
      <Stack.Screen options={{ title: item ? "Ubah menu" : "Tambah menu" }} />
      <ItemForm restaurant={r} item={item} categories={data.categories} onSaved={() => router.back()} />
      {item && (
        <View style={{ gap: 6 }}>
          <ErrorText>{deleteError}</ErrorText>
          <Button title="Hapus menu" variant="destructive" onPress={remove} />
        </View>
      )}
    </OwnerPage>
  );
}

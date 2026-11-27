import { Stack } from "expo-router";
import { Text, View } from "react-native";
import { Button, Loading } from "@/components/nota/ui";
import { RestaurantProvider, useRestaurant } from "@/features/owner/restaurant";
import { C, F, T } from "@/theme";

/** Setup wizard (profil → menu → meja) until setup_step reaches 3, then the tabs + pushed screens. */
function OwnerStack() {
  const { restaurant, offline, reload } = useRestaurant();
  if (restaurant === undefined && offline)
    return (
      <View style={{ flex: 1, justifyContent: "center", gap: 16, padding: 24, backgroundColor: C.paper }}>
        <Text style={T.section}>Tidak bisa memuat restoran</Text>
        <Text style={[T.body, { color: C.ink2 }]}>Koneksi bermasalah. Cek internet lalu coba lagi.</Text>
        <Button title="Coba lagi" onPress={reload} />
      </View>
    );
  if (restaurant === undefined) return <Loading />;
  const done = !!restaurant && restaurant.setup_step >= 3;
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackButtonDisplayMode: "minimal",
        headerShadowVisible: false,
        headerStyle: { backgroundColor: C.paper },
        headerTintColor: C.ink,
        headerTitleStyle: { fontFamily: F.displaySemi, fontSize: 17, color: C.ink },
        contentStyle: { backgroundColor: C.paper },
      }}
    >
      <Stack.Protected guard={!done}>
        <Stack.Screen name="setup" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={done}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pesanan/[id]" options={{ title: "Detail pesanan" }} />
        <Stack.Screen name="reservasi" options={{ title: "Reservasi" }} />
        <Stack.Screen name="notifikasi" options={{ title: "Notifikasi" }} />
        <Stack.Screen name="menu/kategori" options={{ title: "Kategori" }} />
        <Stack.Screen name="menu/item/[id]" options={{ title: "Menu" }} />
        <Stack.Screen name="pengaturan/pembayaran" options={{ title: "Metode pembayaran" }} />
        <Stack.Screen name="pengaturan/profil-restoran" options={{ title: "Profil restoran" }} />
        <Stack.Screen name="langganan" options={{ title: "Langganan" }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function OwnerLayout() {
  return (
    <RestaurantProvider>
      <OwnerStack />
    </RestaurantProvider>
  );
}

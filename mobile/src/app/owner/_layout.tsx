import { Stack } from "expo-router";
import { Loading } from "@/components/nota/ui";
import { RestaurantProvider, useRestaurant } from "@/features/owner/restaurant";
import { C, F } from "@/theme";

/** Setup wizard (profil → menu → meja) until setup_step reaches 3, then the tabs + pushed screens. */
function OwnerStack() {
  const { restaurant } = useRestaurant();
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

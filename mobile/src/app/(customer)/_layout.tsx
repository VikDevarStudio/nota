// Shared URLs (/pesanan, /reservasi, /) also exist in the (owner) group, so hrefs to them carry the (customer) group.
import { Stack } from "expo-router";
import { C, F } from "@/theme";

export default function CustomerLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: C.cobalt,
        headerTitleStyle: { fontFamily: F.displaySemi, color: C.ink },
        headerStyle: { backgroundColor: C.paper },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: C.paper },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="restoran/[slug]" options={{ title: "" }} />
      <Stack.Screen name="cari" options={{ title: "Cari" }} />
      <Stack.Screen name="keranjang" options={{ title: "Keranjang" }} />
      <Stack.Screen name="bayar/[orderId]" options={{ title: "Pembayaran" }} />
      <Stack.Screen name="pesanan/[id]" options={{ title: "Status pesanan" }} />
      <Stack.Screen name="reservasi/baru" options={{ title: "Reservasi" }} />
      <Stack.Screen name="reservasi/[id]" options={{ title: "Reservasi" }} />
      <Stack.Screen name="hapus-akun" options={{ title: "Hapus akun" }} />
    </Stack>
  );
}

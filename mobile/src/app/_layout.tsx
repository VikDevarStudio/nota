import { FamiljenGrotesk_600SemiBold, FamiljenGrotesk_700Bold } from "@expo-google-fonts/familjen-grotesk";
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold } from "@expo-google-fonts/onest";
import { SplineSansMono_500Medium } from "@expo-google-fonts/spline-sans-mono";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { APP } from "@/lib/api";
import { SessionProvider, useSession } from "@/lib/session";
import { C, F } from "@/theme";

SplashScreen.preventAutoHideAsync();

/** Which screens exist depends on auth state (Stack.Protected) and on the app variant (customer vs owner). */
function RootNavigator() {
  const { loading, session, profile, recovering } = useSession();
  const ready = !loading && (!session || profile !== undefined);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  const signedIn = !!session;
  const complete = signedIn && !!profile?.username && !recovering;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.paper } }}>
      {/* First = fallback when a protected screen disappears (sign in/out); it redirects. */}
      <Stack.Screen name="index" />
      <Stack.Screen name="auth" />
      <Stack.Screen
        name="legal/[slug]"
        options={{
          headerShown: true,
          title: "",
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.paper },
          headerTintColor: C.ink,
          headerTitleStyle: { fontFamily: F.displaySemi, fontSize: 17, color: C.ink },
        }}
      />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && recovering}>
        <Stack.Screen name="sandi-baru" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !recovering && !profile?.username}>
        <Stack.Screen name="lengkapi-profil" />
      </Stack.Protected>
      <Stack.Protected guard={complete && APP === "customer"}>
        <Stack.Screen name="(customer)" />
      </Stack.Protected>
      <Stack.Protected guard={complete && APP === "owner"}>
        <Stack.Screen name="owner" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    FamiljenGrotesk_600SemiBold,
    FamiljenGrotesk_700Bold,
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
    SplineSansMono_500Medium,
  });
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

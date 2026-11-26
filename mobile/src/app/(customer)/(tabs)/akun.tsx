import { ExportDataButton } from "@/components/nota/export-data";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Pressable, Text, View } from "react-native";
import { ProfileForm } from "@/components/nota/profile-form";
import { Button, Card } from "@/components/nota/ui";
import { Screen } from "@/features/customer/ui";
import { API_URL } from "@/lib/api";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { C, R, S, T } from "@/theme";

const LEGAL: [string, string][] = [
  ["/legal/privasi", "Kebijakan Privasi"],
  ["/legal/syarat", "Syarat Layanan"],
  ["/legal/refund", "Kebijakan Refund"],
  ["/legal/cookie", "Kebijakan Cookie"],
];

export default function Akun() {
  const { session } = useSession();
  const links: [string, string, () => void][] = [
    ...LEGAL.map(([path, label]) => [path, label, () => WebBrowser.openBrowserAsync(`${API_URL}${path}`)] as [string, string, () => void]),
    ["hapus", "Hapus akun", () => router.push("/hapus-akun")],
  ];
  return (
    <Screen edges={["top"]}>
      <Text style={T.title} accessibilityRole="header">Akun</Text>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 2 }}>
          <Text style={T.sub}>Profil</Text>
          <Text style={T.small}>{session?.user.email}</Text>
        </View>
        <ProfileForm />
      </Card>
      <View style={{ backgroundColor: C.white, borderRadius: R.ticket, overflow: "hidden", ...S.l2 }}>
        {links.map(([key, label, onPress], i) => (
          <Pressable
            key={key}
            accessibilityRole={key === "hapus" ? "button" : "link"}
            onPress={onPress}
            style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 16, justifyContent: "center", borderTopWidth: i ? 1 : 0, borderColor: C.line, backgroundColor: pressed ? C.sheet : C.white })}
          >
            <Text style={T.body}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <ExportDataButton />
      <Button title="Keluar" variant="destructive" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}

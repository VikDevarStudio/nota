import { Stack, useLocalSearchParams } from "expo-router";
import { Linking, Text, View } from "react-native";
import { Page } from "@/components/nota/ui";
import { APP } from "@/lib/api";
import { CONTACT, isLegalSlug, LEGAL, LEGAL_NOTICE, LEGAL_UPDATED } from "@/lib/legal";
import { C, F, R, T } from "@/theme";

const body = [T.body, { color: C.ink2 }];

/** Native copy of the web /legal/* pages; reachable signed in or out, from both app variants. */
export default function Legal() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  if (!isLegalSlug(slug)) return <Page edges={["bottom"]}><Text style={T.body}>Halaman tidak ditemukan.</Text></Page>;
  const doc = LEGAL[slug];
  return (
    <Page edges={["bottom"]}>
      <Stack.Screen options={{ title: doc.title }} />
      <Text style={T.caption}>Terakhir diperbarui {LEGAL_UPDATED}</Text>
      <Text style={[T.small, { backgroundColor: C.hlTint, color: C.warnTx, borderRadius: R.panel, padding: 12 }]}>{LEGAL_NOTICE}</Text>
      {doc.sections.map((s, i) => (
        <View key={i} style={{ gap: 8 }}>
          {s.heading && <Text accessibilityRole="header" style={T.sub}>{s.heading}</Text>}
          {s.blocks.map((b, j) =>
            typeof b === "string" ? (
              <Text key={j} style={body}>{b}</Text>
            ) : (
              <View key={j} style={{ gap: 6 }}>
                {b.map((li) => (
                  <View key={li} style={{ flexDirection: "row", gap: 8, paddingLeft: 4 }}>
                    <Text style={body}>•</Text>
                    <Text style={[body, { flex: 1 }]}>{li}</Text>
                  </View>
                ))}
              </View>
            ),
          )}
        </View>
      ))}
      {slug === "hapus-akun" && APP === "owner" && (
        <Text style={[T.body, { fontFamily: F.sansSemi }]}>Akun pemilik restoran tidak bisa dihapus dari aplikasi. Hubungi kami lewat kontak di bawah untuk menutup restoran dan menghapus akun.</Text>
      )}
      <Text accessibilityRole="header" style={T.sub}>Kontak</Text>
      {CONTACT ? (
        <Text accessibilityRole="link" style={[T.body, { color: C.cobalt, textDecorationLine: "underline" }]} onPress={() => Linking.openURL(`mailto:${CONTACT}`)}>
          {CONTACT}
        </Text>
      ) : (
        <Text style={body}>Hubungi pengelola proyek melalui dosen pengampu IF350 UMN.</Text>
      )}
    </Page>
  );
}

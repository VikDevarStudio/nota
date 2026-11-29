import { ExportDataButton } from "@/components/nota/export-data";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { ProfileForm } from "@/components/nota/profile-form";
import { Button, Card } from "@/components/nota/ui";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { OpenToggle } from "@/features/owner/forms";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { List, NavRow, OwnerPage, SectionTitle, Sep } from "@/features/owner/ui";
import { T } from "@/theme";

const LEGAL = [
  ["privasi", "Kebijakan Privasi"],
  ["syarat", "Syarat Layanan"],
  ["refund", "Kebijakan Refund"],
  ["cookie", "Kebijakan Cookie"],
  ["aksesibilitas", "Aksesibilitas"],
  ["hapus-akun", "Hapus akun"],
] as const;

export default function Pengaturan() {
  const { r, reload } = useMyRestaurant();
  const { session } = useSession();
  return (
    <OwnerPage title="Pengaturan">
      <List>
        <NavRow title="Profil restoran" subtitle={r.name} onPress={() => router.push("/owner/pengaturan/profil-restoran")} />
      </List>
      <OpenToggle key={String(r.is_open)} restaurant={r} onChanged={reload} />
      <List>
        <NavRow title="Langganan Nota" subtitle="Rp 249.000 per 30 hari" onPress={() => router.push("/owner/langganan")} />
        <Sep />
        <NavRow title="Metode pembayaran" subtitle="QRIS, transfer bank, e-wallet" onPress={() => router.push("/owner/pengaturan/pembayaran")} />
        <Sep />
        <NavRow title="Reservasi" onPress={() => router.push("/owner/reservasi")} />
        <Sep />
        <NavRow title="Notifikasi" onPress={() => router.push("/owner/notifikasi")} />
      </List>

      <SectionTitle>Akun kamu</SectionTitle>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 2 }}>
          <Text style={T.sub}>Profil</Text>
          <Text style={T.small}>{session?.user.email}</Text>
        </View>
        <ProfileForm />
      </Card>
      <List>
        {LEGAL.map(([slug, label], i) => (
          <View key={slug}>
            {i > 0 && <Sep />}
            <NavRow title={label} onPress={() => router.push(`/legal/${slug}`)} />
          </View>
        ))}
      </List>
      <ExportDataButton />
      <Button title="Keluar" variant="destructive" onPress={() => supabase.auth.signOut()} />
    </OwnerPage>
  );
}

import { Text } from "react-native";
import { Brand } from "@/components/nota/brand";
import { ProfileForm } from "@/components/nota/profile-form";
import { Button, Page } from "@/components/nota/ui";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";

export default function LengkapiProfil() {
  return (
    <Page>
      <Brand />
      <Text style={T.title}>Satu langkah lagi</Text>
      <Text style={T.small}>Isi nama dan username. Ini yang dilihat restoran saat kamu pesan.</Text>
      <ProfileForm submitLabel="Lanjut" />
      <Button title="Keluar" variant="ghost" onPress={() => supabase.auth.signOut()} />
    </Page>
  );
}

import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Text } from "react-native";
import { Button, Field } from "@/components/nota/ui";
import { Screen, TextButton } from "@/features/customer/ui";
import { API_URL, api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { C, T } from "@/theme";

export default function HapusAkun() {
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setError(null);
    setPending(true);
    const res = await api("deleteAccount", { confirm: confirmText });
    setPending(false);
    if (!res.ok) return setError(res.error);
    // The server already deleted the user; only clear the local session (root layout then shows sign-in).
    await supabase.auth.signOut({ scope: "local" });
  }

  return (
    <Screen>
      <Text style={T.section} accessibilityRole="header">Hapus akun permanen</Text>
      <Text style={[T.body, { color: C.ink2 }]}>
        Akun dan profilmu dihapus. Riwayat pesanan tetap tersimpan di restoran tanpa namamu. Tidak bisa dibatalkan. Selesaikan atau batalkan dulu pesanan dan reservasi yang masih berjalan.
      </Text>
      <TextButton title="Baca info lengkap" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/legal/hapus-akun`)} />
      <Field label="Ketik HAPUS untuk konfirmasi" value={confirmText} onChangeText={setConfirmText} autoCapitalize="characters" autoComplete="off" autoCorrect={false} error={error} />
      <Button title={pending ? "Menghapus…" : "Hapus akun saya permanen"} variant="destructive" loading={pending} disabled={confirmText.trim().toUpperCase() !== "HAPUS"} onPress={submit} />
    </Screen>
  );
}

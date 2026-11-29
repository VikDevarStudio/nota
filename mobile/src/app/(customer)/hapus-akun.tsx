import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { Button, Field } from "@/components/nota/ui";
import { Screen, TextButton } from "@/features/customer/ui";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { C, T } from "@/theme";

export default function HapusAkun() {
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [reauth, setReauth] = useState(false);

  async function submit() {
    setError(null);
    setPending(true);
    const res = await api<object>("deleteAccount", { confirm: confirmText });
    setPending(false);
    if (!res.ok) return setError(res.error), setReauth("reauth" in res && !!res.reauth);
    // The server already deleted the user; only clear the local session (root layout then shows sign-in).
    await supabase.auth.signOut({ scope: "local" });
  }

  return (
    <Screen>
      <Text style={T.section} accessibilityRole="header">Hapus akun permanen</Text>
      <Text style={[T.body, { color: C.ink2 }]}>
        Akun dan profilmu dihapus. Riwayat pesanan tetap tersimpan di restoran tanpa namamu. Tidak bisa dibatalkan. Selesaikan atau batalkan dulu pesanan dan reservasi yang masih berjalan.
      </Text>
      <TextButton title="Baca info lengkap" onPress={() => router.push("/legal/hapus-akun")} />
      <Field required label="Ketik HAPUS untuk konfirmasi" value={confirmText} onChangeText={setConfirmText} autoCapitalize="characters" autoComplete="off" autoCorrect={false} error={error} />
      {reauth ? (
        // Server needs a sign-in from the last 15 minutes; signing out shows the sign-in screen.
        <Button title="Masuk ulang" onPress={() => supabase.auth.signOut({ scope: "local" })} />
      ) : (
        <Button title={pending ? "Menghapus…" : "Hapus akun saya permanen"} variant="destructive" loading={pending} disabled={confirmText.trim().toUpperCase() !== "HAPUS"} onPress={submit} />
      )}
    </Screen>
  );
}

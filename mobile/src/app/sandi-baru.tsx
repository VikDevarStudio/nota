import { useState } from "react";
import { Text } from "react-native";
import { Brand } from "@/components/nota/brand";
import { PasswordFields } from "@/components/nota/password-fields";
import { Button, ErrorText, Page } from "@/components/nota/ui";
import { friendly, strong } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";

/** After a password-reset code: the user is signed in and must set a new password. */
export default function SandiBaru() {
  const { setRecovering } = useSession();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!strong(pw)) return setError("Kata sandi belum memenuhi semua syarat");
    if (pw !== confirm) return setError("Konfirmasi kata sandi tidak sama");
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(friendly(error.message));
    setRecovering(false);
  }

  return (
    <Page>
      <Brand />
      <Text style={T.title}>Buat kata sandi baru</Text>
      <PasswordFields label="Kata sandi baru" pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} />
      <ErrorText>{error}</ErrorText>
      <Button title={busy ? "Menyimpan…" : "Simpan dan masuk"} loading={busy} disabled={!strong(pw) || pw !== confirm} onPress={save} />
      <Button title="Keluar" variant="ghost" disabled={busy} onPress={() => supabase.auth.signOut()} />
    </Page>
  );
}

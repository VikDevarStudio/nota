import { useState } from "react";
import { Text } from "react-native";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { C, T } from "@/theme";
import { Button, ErrorText, Field } from "./ui";

/** Name + username (shown to restaurants) + optional phone. RLS lets a user update only their own row. */
export function ProfileForm({ submitLabel = "Simpan" }: { submitLabel?: string }) {
  const { session, profile, reloadProfile } = useSession();
  const [name, setName] = useState(profile?.full_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const u = username.trim().toLowerCase();
    const p = phone.trim();
    if (name.trim().length < 2) return setMsg({ ok: false, text: "Nama minimal 2 huruf" });
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) return setMsg({ ok: false, text: "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah" });
    if (p && !/^(\+?62|0)8\d{7,12}$/.test(p)) return setMsg({ ok: false, text: "Nomor HP belum benar, contoh 08123456789" });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.from("profiles").update({ full_name: name.trim().slice(0, 60), username: u, phone: p || null }).eq("id", session!.user.id);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: /duplicate|unique/i.test(error.message) ? "Username sudah dipakai orang lain." : "Gagal menyimpan profil." });
    setMsg({ ok: true, text: "Profil tersimpan." });
    await reloadProfile();
  }

  return (
    <>
      <Field label="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" maxLength={60} />
      <Field
        label="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoComplete="username"
        maxLength={20}
        placeholder="budi_santoso"
        helper="Ditampilkan ke restoran saat kamu pesan. Email tidak ditampilkan."
      />
      <Field label="Nomor HP (opsional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="08123456789" />
      {msg?.ok ? <Text style={[T.small, { color: C.ok }]}>{msg.text}</Text> : <ErrorText>{msg?.text}</ErrorText>}
      <Button title={busy ? "Menyimpan…" : submitLabel} loading={busy} onPress={save} />
    </>
  );
}

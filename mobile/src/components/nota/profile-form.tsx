import { useState } from "react";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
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
  // Consent not recorded yet (Google/OTP sign-ups skip the Daftar checkbox): unticked Terms/Privacy + age boxes, timestamped (same as the web).
  const firstTime = !profile?.terms_accepted_at;
  const [terms, setTerms] = useState(false);
  const [age, setAge] = useState(false);

  async function save() {
    const u = username.trim().toLowerCase();
    const p = phone.trim();
    if (name.trim().length < 2) return setMsg({ ok: false, text: "Nama minimal 2 huruf" });
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) return setMsg({ ok: false, text: "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah" });
    if (p && !/^(\+?62|0)8\d{7,12}$/.test(p)) return setMsg({ ok: false, text: "Nomor HP belum benar, contoh 08123456789" });
    if (firstTime && !(terms && age)) return setMsg({ ok: false, text: "Centang persetujuan Syarat, Privasi, dan usia dulu." });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim().slice(0, 60), username: u, phone: p || null, ...(firstTime ? { terms_accepted_at: new Date().toISOString() } : {}) })
      .eq("id", session!.user.id);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: /duplicate|unique/i.test(error.message) ? "Username sudah dipakai orang lain." : "Gagal menyimpan profil." });
    setMsg({ ok: true, text: "Profil tersimpan." });
    await reloadProfile();
  }

  return (
    <>
      <Field required label="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" maxLength={60} />
      <Field
        required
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
      {firstTime && (
        <View style={{ gap: 8 }}>
          <Check checked={terms} onToggle={() => setTerms((v) => !v)} label="Saya menyetujui Syarat Layanan dan Kebijakan Privasi.">
            <Text style={[T.small, { color: C.cobalt }]} onPress={() => router.push("/legal/syarat")}>
              Baca Syarat
            </Text>
            <Text style={[T.small, { color: C.cobalt }]} onPress={() => router.push("/legal/privasi")}>
              Baca Privasi
            </Text>
          </Check>
          <Check checked={age} onToggle={() => setAge((v) => !v)} label="Saya berusia 18 tahun ke atas, atau memakai Nota dengan izin orang tua/wali." />
        </View>
      )}
      {msg?.ok ? <Text style={[T.small, { color: C.ok }]}>{msg.text}</Text> : <ErrorText>{msg?.text}</ErrorText>}
      <Button
        title={busy ? "Menyimpan…" : submitLabel}
        loading={busy}
        disabled={name.trim().length < 2 || !/^[a-z0-9_.]{3,20}$/.test(username.trim().toLowerCase()) || (firstTime && !(terms && age))}
        onPress={save}
      />
    </>
  );
}

/** Checkbox row; `text` replaces the visible label (e.g. with tappable links), `label` stays the a11y name. */
export function Check({ checked, onToggle, label, text, children }: { checked: boolean; onToggle: () => void; label: string; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} onPress={onToggle} style={{ flexDirection: "row", gap: 12, minHeight: 44, alignItems: "flex-start" }}>
        <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 1.5, borderColor: checked ? C.cobalt : C.lineUi, backgroundColor: checked ? C.cobalt : C.white, alignItems: "center", justifyContent: "center", marginTop: 1 }}>
          {checked && <Text style={{ color: C.white, fontSize: 14, lineHeight: 16 }}>✓</Text>}
        </View>
        <Text style={[T.small, { flex: 1 }]}>{text ?? label}</Text>
      </Pressable>
      {children && <View style={{ flexDirection: "row", gap: 16, paddingLeft: 34 }}>{children}</View>}
    </View>
  );
}

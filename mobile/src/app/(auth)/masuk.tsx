import { router } from "expo-router";
import { useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { Brand } from "@/components/nota/brand";
import { CAPTCHA_FAILED, useCaptcha } from "@/components/nota/captcha";
import { CodeInput } from "@/components/nota/code-input";
import { Check } from "@/components/nota/profile-form";
import { PasswordFields } from "@/components/nota/password-fields";
import { Button, ErrorText, Field, Page } from "@/components/nota/ui";
import { APP } from "@/lib/api";
import { friendly, normEmail, signInWithGoogle, strong, TAKEN, validEmail } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { C, F, R, T } from "@/theme";

type Mode = "masuk" | "daftar" | "kode" | "lupa";
type Verify = { type: "signup" | "email" | "recovery"; email: string };

/** Sign in / sign up: Google, email + password, or a one-time email code typed in the app. */
export default function Masuk() {
  const { setRecovering } = useSession();
  const [mode, setMode] = useState<Mode>("masuk");
  const [verify, setVerify] = useState<Verify | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const captcha = useCaptcha();

  async function run(task: () => Promise<string | null | void>) {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const err = await task();
      if (err) setError(err);
    } catch (e) {
      setError(friendly(String(e)));
    } finally {
      setBusy(false);
    }
  }

  const needEmail = () => (validEmail(email) ? null : "Format email belum benar");
  // Submit looks disabled until the current mode's fields (and consent) are filled.
  const ready =
    validEmail(email) &&
    (mode !== "masuk" || !!pw) &&
    (mode !== "daftar" || (name.trim().length >= 2 && strong(pw) && pw === confirm && consent));

  const submit = (code?: string) =>
    run(async () => {
      const e = normEmail(email);
      if (verify) {
        const tk = (code ?? token).trim();
        if (!/^\d{6,10}$/.test(tk)) return "Kode berupa angka dari email";
        if (verify.type === "recovery") setRecovering(true);
        const { error } = await supabase.auth.verifyOtp({ email: verify.email, token: tk, type: verify.type });
        if (error) {
          setRecovering(false);
          return friendly(error.message);
        }
        return; // session listener moves to the next screen
      }
      const bad = needEmail();
      if (bad) return bad;
      if (mode === "masuk") {
        if (!pw) return "Isi kata sandi";
        const captchaToken = await captcha.token();
        if (captchaToken === null) return CAPTCHA_FAILED;
        const { error } = await supabase.auth.signInWithPassword({ email: e, password: pw, options: { captchaToken } });
        return error ? friendly(error.message) : null;
      }
      if (mode === "daftar") {
        if (name.trim().length < 2) return "Nama minimal 2 huruf";
        if (!strong(pw)) return "Kata sandi belum memenuhi semua syarat";
        if (pw !== confirm) return "Konfirmasi kata sandi tidak sama";
        if (!consent) return "Centang persetujuan usia, Syarat Layanan, dan Kebijakan Privasi dulu.";
        const captchaToken = await captcha.token();
        if (captchaToken === null) return CAPTCHA_FAILED;
        // terms_accepted: the DB trigger stamps profiles.terms_accepted_at from this metadata.
        const { data, error } = await supabase.auth.signUp({ email: e, password: pw, options: { captchaToken, data: { full_name: name.trim().slice(0, 60), terms_accepted: "true" } } });
        if (error) return /already registered|already exists/i.test(error.message) ? TAKEN : friendly(error.message);
        if (data.user && data.user.identities?.length === 0) return TAKEN; // existing account (incl. Google)
        setVerify({ type: "signup", email: e });
        return;
      }
      const captchaToken = await captcha.token();
      if (captchaToken === null) return CAPTCHA_FAILED;
      if (mode === "kode") {
        const { error } = await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true, captchaToken } });
        if (error) return friendly(error.message);
        setVerify({ type: "email", email: e });
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(e, { captchaToken });
      if (error && !/not found/i.test(error.message)) return friendly(error.message);
      setVerify({ type: "recovery", email: e });
    });

  // Each mode starts empty: nothing typed in Masuk carries over to Daftar (or the other way).
  const switchTo = (m: Mode) => {
    setMode(m);
    setError(null);
    setName("");
    setEmail("");
    setPw("");
    setConfirm("");
    setConsent(false);
  };
  const link = (label: string, onPress: () => void, color: string = C.cobalt) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ paddingVertical: 10, alignSelf: "center" }}>
      <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color }}>{label}</Text>
    </Pressable>
  );

  const tab = (m: Mode, label: string) => (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: mode === m }}
      onPress={() => switchTo(m)}
      style={{ flex: 1, minHeight: 44, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: mode === m ? C.white : "transparent" }}
    >
      <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: mode === m ? C.ink : C.ink2 }}>{label}</Text>
    </Pressable>
  );

  return (
    <Page>
      <Brand />
      <View style={{ gap: 4 }}>
        <Text style={T.title}>{APP === "owner" ? "Kelola restoranmu" : "Selamat datang"}</Text>
        <Text style={T.small}>{APP === "owner" ? "Satu akun bisa dipakai di Nota dan Nota Resto." : "Pesan dari meja, reservasi, dan bayar tanpa antre."}</Text>
      </View>

      {(mode === "masuk" || mode === "daftar") && (
        <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: C.sheet, borderRadius: R.pill, padding: 4 }}>
          {tab("masuk", "Masuk")}
          {tab("daftar", "Daftar")}
        </View>
      )}
      {mode === "lupa" && <Text style={T.body}>Masukkan email akunmu. Kami kirim kode untuk membuat kata sandi baru.</Text>}
      {mode === "kode" && <Text style={T.body}>Tanpa kata sandi: kami kirim kode verifikasi ke emailmu.</Text>}

      {mode === "daftar" && <Field required label="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" placeholder="Budi Santoso" maxLength={60} />}
      <Field required label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" placeholder="nama@email.com" />
      {mode === "masuk" && (
        <View style={{ gap: 2 }}>
          <Field required label="Kata sandi" value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" />
          <Pressable accessibilityRole="button" onPress={() => switchTo("lupa")} style={{ alignSelf: "flex-end", paddingVertical: 8 }}>
            <Text style={{ fontFamily: F.sansSemi, fontSize: 14, color: C.cobalt }}>Lupa kata sandi?</Text>
          </Pressable>
        </View>
      )}
      {mode === "daftar" && <PasswordFields pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} />}
      {mode === "daftar" && (
        <Check
          checked={consent}
          onToggle={() => setConsent((v) => !v)}
          label="Saya berusia 18 tahun ke atas (atau memakai Nota dengan izin orang tua/wali) dan menyetujui Syarat Layanan serta Kebijakan Privasi."
          text={
            <>
              Saya berusia 18 tahun ke atas (atau memakai Nota dengan izin orang tua/wali) dan menyetujui{" "}
              <Text style={{ color: C.cobalt, textDecorationLine: "underline" }} onPress={() => router.push("/legal/syarat")}>
                Syarat Layanan
              </Text>{" "}
              serta{" "}
              <Text style={{ color: C.cobalt, textDecorationLine: "underline" }} onPress={() => router.push("/legal/privasi")}>
                Kebijakan Privasi
              </Text>
              .
            </>
          }
        />
      )}

      <ErrorText>{verify ? null : error}</ErrorText>
      <Button title={busy ? "Memproses…" : mode === "masuk" ? "Masuk" : mode === "daftar" ? "Daftar" : "Kirim kode"} loading={busy} disabled={!ready} onPress={() => submit()} />
      {captcha.element}

      <View>
        {mode !== "kode" && link("Masuk pakai kode email", () => switchTo("kode"))}
        {(mode === "kode" || mode === "lupa") && link("Kembali ke masuk dengan kata sandi", () => switchTo("masuk"), C.ink2)}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }} accessible={false}>
        <View style={{ flex: 1, height: 1, backgroundColor: C.sheet }} />
        <Text style={T.caption}>atau</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: C.sheet }} />
      </View>
      <Button
        title="Lanjut dengan Google"
        variant="dark"
        disabled={busy}
        icon={<Image source={require("../../../assets/images/google-g.png")} style={{ width: 20, height: 20 }} accessibilityIgnoresInvertColors />}
        style={{ backgroundColor: C.white, borderWidth: 1.5, borderColor: C.lineUi }}
        textColor={C.ink}
        onPress={() => run(signInWithGoogle)}
      />

      <Text style={[T.caption, { textAlign: "center" }]}>
        Dengan melanjutkan, kamu setuju dengan{" "}
        <Text style={{ textDecorationLine: "underline" }} onPress={() => router.push("/legal/syarat")}>
          Syarat Layanan
        </Text>{" "}
        dan{" "}
        <Text style={{ textDecorationLine: "underline" }} onPress={() => router.push("/legal/privasi")}>
          Kebijakan Privasi
        </Text>
        .
      </Text>
      {/* Code entry as a popup over the form; closing it ("Ganti email") returns to the form as it was. */}
      <Modal visible={!!verify} transparent animationType="fade" statusBarTranslucent onRequestClose={() => (setVerify(null), setToken(""), setError(null))}>
        <View style={{ flex: 1, backgroundColor: "rgba(23,24,28,0.5)", paddingHorizontal: 20, paddingTop: 120 }}>
          <View accessibilityViewIsModal style={{ backgroundColor: C.white, borderRadius: R.ticket, padding: 20, gap: 16 }}>
            <Text style={T.section} accessibilityRole="header">Masukkan kode</Text>
            <Text style={T.body}>
              Kode verifikasi dikirim ke <Text style={{ fontFamily: F.sansSemi }}>{verify?.email}</Text>. Cek juga folder Spam.
            </Text>
            <CodeInput value={token} onChange={setToken} onComplete={(c) => submit(c)} error={verify ? error : null} />
            <Button title={busy ? "Memeriksa…" : "Lanjut"} loading={busy} onPress={() => submit()} />
            {link("Ganti email atau kirim ulang", () => (setVerify(null), setToken(""), setError(null)))}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

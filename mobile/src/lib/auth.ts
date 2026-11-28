import Constants, { ExecutionEnvironment } from "expo-constants";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";

/** Same rules as the web (nota/lib/password.ts) and Supabase Auth settings. */
export const PASSWORD_RULES = [
  { label: "Minimal 8 karakter", test: (p: string) => p.length >= 8 },
  { label: "Huruf besar dan kecil", test: (p: string) => /[A-Z]/.test(p) && /[a-z]/.test(p) },
  { label: "Angka", test: (p: string) => /\d/.test(p) },
  { label: "Simbol, misalnya @ # ! -", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;
export const strong = (p: string) => p.length <= 72 && PASSWORD_RULES.every((r) => r.test(p));

export const normEmail = (e: string) => e.trim().toLowerCase();
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail(e));

export function friendly(message: string) {
  if (/captcha/i.test(message)) return "Verifikasi captcha gagal atau kedaluwarsa. Coba lagi.";
  if (/rate limit|security purposes|too many/i.test(message)) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  if (/invalid login credentials/i.test(message)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(message)) return "Email belum diverifikasi. Masuk pakai kode untuk verifikasi.";
  if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(message)) return "Kode salah atau sudah kedaluwarsa. Minta kode baru.";
  if (/pwned|weak|compromised/i.test(message)) return "Kata sandi ini pernah bocor di internet. Pakai kata sandi lain.";
  if (/same.*password|different from the old/i.test(message)) return "Kata sandi baru harus berbeda dari yang lama.";
  if (/network|fetch/i.test(message)) return "Koneksi bermasalah. Cek internet lalu coba lagi.";
  return "Gagal memproses. Coba lagi sebentar.";
}

export const TAKEN = "Email ini sudah terdaftar. Silakan masuk, lanjut dengan Google, atau pakai Lupa kata sandi.";

// Native Google account picker (APK only; Expo Go lacks the native module, so it falls back to the browser flow).
const WEB_CLIENT_ID = "542472138591-va4k095soaujkamon8ghvqc4l948okek.apps.googleusercontent.com"; // public OAuth client id
// eslint-disable-next-line @typescript-eslint/no-require-imports
const native: typeof import("@react-native-google-signin/google-signin") | null = (() => {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  try {
    const m = require("@react-native-google-signin/google-signin") as typeof import("@react-native-google-signin/google-signin");
    m.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    return m;
  } catch {
    return null;
  }
})();

export async function signInWithGoogle(): Promise<string | null> {
  if (!native) return signInWithGoogleBrowser();
  try {
    await native.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await native.GoogleSignin.signIn();
    if (!native.isSuccessResponse(res)) return null; // user closed the picker
    if (!res.data.idToken) return "Masuk dengan Google gagal. Coba lagi.";
    const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: res.data.idToken });
    return error ? friendly(error.message) : null;
  } catch (e) {
    if (native.isErrorWithCode(e) && e.code === native.statusCodes.IN_PROGRESS) return null;
    return "Masuk dengan Google gagal. Coba lagi.";
  }
}

/**
 * Fallback: Google via the system browser + PKCE. Needs a development build or the APK (custom scheme);
 * Expo Go can't receive the redirect. Register "nota://**" and "notaresto://**" in Supabase Redirect URLs.
 */
async function signInWithGoogleBrowser(): Promise<string | null> {
  const redirectTo = makeRedirectUri({ path: "auth" });
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data.url) return "Masuk dengan Google belum tersedia.";
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  // Android may deliver the redirect as a deep link instead ("dismiss"); src/app/auth.tsx finishes it then.
  if (res.type !== "success") return null;
  const code = new URL(res.url).searchParams.get("code");
  if (!code) return "Masuk dengan Google gagal. Coba lagi.";
  const { error: ex } = await supabase.auth.exchangeCodeForSession(code);
  if (!ex) return null;
  // The deep-link route may have used the (single-use) code first.
  const { data: now } = await supabase.auth.getSession();
  return now.session ? null : friendly(ex.message);
}

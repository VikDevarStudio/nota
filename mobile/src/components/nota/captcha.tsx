import { createElement, useRef, type ComponentType, type ReactNode } from "react";

// Minimal local shape of @hcaptcha/react-native-hcaptcha's default export (ConfirmHcaptcha), so typecheck passes without the package.
type HcaptchaEvent = { nativeEvent: { data: string }; success?: boolean; markUsed?: () => void };
type HcaptchaRef = { show: () => void; hide: () => void };
type HcaptchaProps = { ref: React.Ref<HcaptchaRef>; siteKey: string; baseUrl: string; languageCode: string; size?: "invisible" | "normal" | "compact"; showLoading?: boolean; onMessage: (e: HcaptchaEvent) => void };

const SITE_KEY = process.env.EXPO_PUBLIC_HCAPTCHA_SITEKEY;
// The page origin the widget pretends to be; it must be an allowed domain of the site key.
const BASE_URL = process.env.EXPO_PUBLIC_HCAPTCHA_BASEURL ?? "https://hcaptcha.com";

// Optional: the package (and react-native-webview) may not be installed; Metro treats a require inside try as optional.
const Hcaptcha: ComponentType<HcaptchaProps> | null = (() => {
  if (!SITE_KEY) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("@hcaptcha/react-native-hcaptcha").default as ComponentType<HcaptchaProps>;
  } catch {
    return null;
  }
})();

export const CAPTCHA_FAILED = "Verifikasi captcha gagal atau dibatalkan. Coba lagi.";

/**
 * hCaptcha for Supabase Auth, on only when EXPO_PUBLIC_HCAPTCHA_SITEKEY is set and the package is installed.
 * `token()` resolves undefined when captcha is off, null when the user cancels or it fails, else a fresh single-use token.
 */
export function useCaptcha(): { element: ReactNode; token: () => Promise<string | null | undefined> } {
  const ref = useRef<HcaptchaRef>(null);
  const pending = useRef<((t: string | null) => void) | null>(null);
  if (!Hcaptcha) return { element: null, token: async () => undefined };

  const settle = (t: string | null) => {
    pending.current?.(t);
    pending.current = null;
  };
  const onMessage = (e: HcaptchaEvent) => {
    const d = e.nativeEvent.data;
    if (d === "open") return;
    ref.current?.hide();
    // Per the package README: success === true means `data` is the token; otherwise it's an event/error code.
    if (e.success && d) {
      e.markUsed?.();
      settle(d);
    } else settle(null);
  };
  return {
    element: createElement(Hcaptcha, { ref, siteKey: SITE_KEY!, baseUrl: BASE_URL, languageCode: "id", size: "invisible", showLoading: true, onMessage }),
    token: () =>
      new Promise((resolve) => {
        settle(null); // drop an older unanswered request
        pending.current = resolve;
        ref.current?.show();
      }),
  };
}

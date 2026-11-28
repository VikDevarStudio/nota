"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

/** Public hCaptcha site key; when unset (local dev) no widget renders and no token is sent. */
export const HCAPTCHA_SITEKEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? "";

type HCaptchaApi = {
  render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; "expired-callback": () => void; theme?: string }) => string;
  reset: (id?: string) => void;
};
declare global {
  interface Window {
    hcaptcha?: HCaptchaApi;
  }
}

let loading: Promise<void> | null = null;
function loadScript() {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://js.hcaptcha.com/1/api.js?render=explicit&hl=id";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("hCaptcha gagal dimuat"));
    document.head.appendChild(s);
  });
  return loading;
}

export type CaptchaHandle = { reset: () => void };

/** "Saya bukan robot" checkbox. Supabase Auth verifies the token server-side (Attack Protection). */
export function Captcha({ onToken, ref }: { onToken: (t: string | null) => void; ref?: Ref<CaptchaHandle> }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  useImperativeHandle(ref, () => ({ reset: () => (id.current !== null && window.hcaptcha?.reset(id.current), onToken(null)) }), [onToken]);

  useEffect(() => {
    if (!HCAPTCHA_SITEKEY || !box.current) return;
    let alive = true;
    loadScript()
      .then(() => {
        if (!alive || !box.current || !window.hcaptcha || id.current !== null) return;
        id.current = window.hcaptcha.render(box.current, { sitekey: HCAPTCHA_SITEKEY, callback: onToken, "expired-callback": () => onToken(null) });
      })
      .catch(() => onToken(null));
    return () => {
      alive = false;
    };
  }, [onToken]);

  if (!HCAPTCHA_SITEKEY) return null;
  return <div ref={box} className="min-h-[78px]" />;
}

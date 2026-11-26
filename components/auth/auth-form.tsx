"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { googleUrl, loginPassword, sendCode, sendReset, signUp, verifyCode, type AuthResult, type CodeType } from "@/app/masuk/actions";
import { Button, Field } from "@/components/ui";
import { cx } from "@/components/ui/cx";

type Mode = "masuk" | "daftar" | "kode" | "lupa";
const OFFLINE: AuthResult = { ok: false, error: "Koneksi bermasalah. Cek internet lalu coba lagi." };

/** Sign in / sign up: Google, email + password, or a 6-digit email code. Codes are typed here, so the session stays in this app. */
export function AuthForm({ initialMode = "masuk", defaultNext }: { initialMode?: Mode; defaultNext?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? defaultNext ?? "";
  const [mode, setMode] = useState<Mode>(initialMode);
  const [verify, setVerify] = useState<{ type: CodeType; email: string } | null>(null);
  const [error, setError] = useState<string | null>(params.get("error") ? "Masuk gagal atau tautan kedaluwarsa. Coba lagi." : null);
  const [pending, start] = useTransition();

  function run(task: () => Promise<AuthResult>, onOk: (r: { to?: string }) => void) {
    setError(null);
    start(async () => {
      const r = await task().catch(() => OFFLINE);
      if (r.ok) onOk(r);
      else setError(r.error);
    });
  }
  const go = (r: { to?: string }) => r.to && router.replace(r.to);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (verify) return run(() => verifyCode({ ...verify, token: f.token, next }), go);
    if (mode === "masuk") return run(() => loginPassword({ email: f.email, password: f.password, next }), go);
    if (mode === "daftar") return run(() => signUp({ fullName: f.fullName, email: f.email, password: f.password }), () => setVerify({ type: "signup", email: f.email.trim() }));
    if (mode === "kode") return run(() => sendCode({ email: f.email }), () => setVerify({ type: "email", email: f.email.trim() }));
    return run(() => sendReset({ email: f.email }), () => setVerify({ type: "recovery", email: f.email.trim() }));
  }

  if (verify) {
    return (
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-section font-bold">Masukkan kode</h2>
          <p className="text-body text-ink-2">
            Kode 6 angka dikirim ke <span className="font-semibold text-ink">{verify.email}</span>. Cek juga folder Spam.
          </p>
        </div>
        <Field label="Kode" name="token" inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="123456" required autoFocus error={error ?? undefined} />
        <Button type="submit" fullWidth disabled={pending}>
          {pending ? "Memeriksa…" : "Lanjut"}
        </Button>
        <button type="button" className="press self-center py-2 text-body font-semibold text-cobalt" onClick={() => (setVerify(null), setError(null))}>
          Ganti email atau kirim ulang
        </button>
      </form>
    );
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => (setMode(m), setError(null))}
      className={cx("press h-11 flex-1 rounded-full text-body font-semibold", mode === m ? "bg-white text-ink shadow-l1" : "text-ink-2")}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => googleUrl(next), (r) => r.to && window.location.assign(r.to))}
        className="press flex h-12 items-center justify-center gap-3 rounded-full border-[1.5px] border-line-ui bg-white text-body font-semibold text-ink"
      >
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        Lanjut dengan Google
      </button>

      <div className="flex items-center gap-3 text-small text-ink-3" aria-hidden>
        <span className="h-px flex-1 bg-line" /> atau <span className="h-px flex-1 bg-line" />
      </div>

      {(mode === "masuk" || mode === "daftar") && (
        <div role="tablist" className="flex rounded-full bg-sheet p-1">
          {tab("masuk", "Masuk")}
          {tab("daftar", "Daftar")}
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {mode === "lupa" && <p className="text-body text-ink-2">Masukkan email akunmu. Kami kirim kode untuk membuat kata sandi baru.</p>}
        {mode === "kode" && <p className="text-body text-ink-2">Tanpa kata sandi: kami kirim kode 6 angka ke emailmu.</p>}
        {mode === "daftar" && <Field label="Nama lengkap" name="fullName" autoComplete="name" placeholder="Budi Santoso" maxLength={60} required />}
        <Field label="Email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="nama@email.com" required />
        {(mode === "masuk" || mode === "daftar") && (
          <Field
            label="Kata sandi"
            name="password"
            type="password"
            autoComplete={mode === "daftar" ? "new-password" : "current-password"}
            minLength={mode === "daftar" ? 8 : undefined}
            helper={mode === "daftar" ? "Minimal 8 karakter." : undefined}
            required
          />
        )}
        {error && (
          <p role="alert" className="text-small text-err-tx">
            {error}
          </p>
        )}
        <Button type="submit" fullWidth disabled={pending}>
          {pending ? "Memproses…" : mode === "masuk" ? "Masuk" : mode === "daftar" ? "Daftar" : "Kirim kode"}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-1">
        {mode === "masuk" && (
          <button type="button" className="press py-2 text-body font-semibold text-cobalt" onClick={() => (setMode("lupa"), setError(null))}>
            Lupa kata sandi?
          </button>
        )}
        {mode !== "kode" ? (
          <button type="button" className="press py-2 text-body font-semibold text-cobalt" onClick={() => (setMode("kode"), setError(null))}>
            Masuk pakai kode email
          </button>
        ) : null}
        {(mode === "kode" || mode === "lupa") && (
          <button type="button" className="press py-2 text-body font-semibold text-ink-2" onClick={() => (setMode("masuk"), setError(null))}>
            Kembali ke masuk dengan kata sandi
          </button>
        )}
      </div>
    </div>
  );
}

"use client";

import { useId, useState } from "react";
import { cx } from "./cx";

/** Must match Supabase → Authentication → Email → "Email OTP Length". */
export const CODE_LENGTH = 8;

/**
 * Boxed one-time-code input (one box per digit). A single real <input> sits over the boxes,
 * so paste, SMS/email autofill and screen readers work as a normal field. Calls onComplete when full.
 */
export function CodeInput({ name, error, disabled, onComplete }: { name: string; error?: string; disabled?: boolean; onComplete: (code: string) => void }) {
  const uid = useId();
  const [code, setCode] = useState("");
  const [focus, setFocus] = useState(true);
  const half = CODE_LENGTH / 2;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={uid} className="sr-only">
        Kode verifikasi {CODE_LENGTH} digit
      </label>
      <div className="relative">
        <div aria-hidden className="flex justify-center gap-1.5 sm:gap-2">
          {Array.from({ length: CODE_LENGTH }, (_, i) => {
            const active = focus && (i === code.length || (i === CODE_LENGTH - 1 && code.length === CODE_LENGTH));
            return (
              <div
                key={i}
                className={cx(
                  "flex h-12 w-8 items-center justify-center rounded-panel border-[1.5px] bg-white font-mono text-lead text-ink sm:w-11",
                  i === half && "ml-2 sm:ml-3",
                  error ? "border-err-tx" : active ? "border-cobalt shadow-input-focus" : "border-line-ui",
                  disabled && "bg-sheet",
                )}
              >
                {code[i] ?? (active ? <span className="h-5 w-px animate-pulse bg-ink" /> : null)}
              </div>
            );
          })}
        </div>
        <input
          id={uid}
          name={name}
          value={code}
          disabled={disabled}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={CODE_LENGTH}
          aria-invalid={error ? true : undefined}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
            setCode(v);
            if (v.length === CODE_LENGTH) onComplete(v);
          }}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
        />
      </div>
      {error && <p className="text-center font-sans text-small text-err-tx">{error}</p>}
    </div>
  );
}

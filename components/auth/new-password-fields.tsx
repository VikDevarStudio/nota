"use client";

import { Check, Eye, EyeSlash } from "@phosphor-icons/react";
import { useState } from "react";
import { Field } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { PASSWORD_RULES } from "@/lib/password";

/** Password + confirmation with a live checklist (names: password, confirm). */
export function NewPasswordFields({ label = "Kata sandi" }: { label?: string }) {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const type = show ? "text" : "password";
  const ok = PASSWORD_RULES.every((r) => r.test(pw));
  // Custom validity lets the surrounding form (useFormComplete) know the rules/match aren't met yet.
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Field label={label} name="password" type={type} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={72} required ref={(el) => el?.setCustomValidity(ok ? "" : "Kata sandi belum memenuhi semua syarat")} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          className="press absolute right-1 bottom-0 flex size-12 items-center justify-center text-ink-2"
        >
          {show ? <EyeSlash size={20} /> : <Eye size={20} />}
        </button>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1" aria-label="Syarat kata sandi">
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(pw);
          return (
            <li key={r.label} className={cx("flex items-center gap-1.5 text-caption", ok ? "text-ok" : "text-ink-3")}>
              <Check size={14} weight="bold" className={ok ? "" : "opacity-30"} aria-hidden />
              <span>
                {r.label}
                <span className="sr-only">{ok ? " terpenuhi" : " belum"}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Field
        label="Ulangi kata sandi"
        name="confirm"
        type={type}
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        maxLength={72}
        error={confirm && confirm !== pw ? "Kata sandi tidak sama" : undefined}
        required
        ref={(el) => el?.setCustomValidity(confirm === pw ? "" : "Kata sandi tidak sama")}
      />
    </div>
  );
}

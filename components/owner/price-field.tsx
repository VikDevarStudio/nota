"use client";

import { useId, useState } from "react";
import { inputCls, labelCls } from "./styles";

const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Rupiah input: "Rp" prefix, dot-grouped digits, mono. Submits as `name` (server strips non-digits). */
export function PriceField({ name = "price", defaultValue = 0 }: { name?: string; defaultValue?: number }) {
  const uid = useId();
  const [value, setValue] = useState(defaultValue > 0 ? group(String(defaultValue)) : "");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={uid} className={labelCls}>
        Harga
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-sans text-lead text-ink-2">Rp</span>
        <input
          id={uid}
          name={name}
          inputMode="numeric"
          autoComplete="off"
          required
          placeholder="0"
          value={value}
          onChange={(e) => setValue(group(e.target.value.replace(/\D/g, "").slice(0, 8)))}
          className={`${inputCls} num h-12 pl-12`}
        />
      </div>
    </div>
  );
}

"use client";

import { Minus, Plus } from "@phosphor-icons/react";
import { cx } from "./cx";

type Props = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
  className?: string;
};

export function Stepper({ value, onChange, min = 0, max = 99, label = "Jumlah", className }: Props) {
  const btn = "press inline-flex size-11 items-center justify-center rounded-full disabled:text-line-ui";
  return (
    <div role="group" aria-label={label} className={cx("inline-flex items-center", className)}>
      <button
        type="button"
        aria-label="Kurangi"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={cx(btn, "bg-sheet text-ink")}
      >
        <Minus size={24} />
      </button>
      <span aria-live="polite" className="min-w-10 text-center font-sans text-body font-semibold text-ink tabular">
        {value}
      </span>
      <button
        type="button"
        aria-label="Tambah"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={cx(btn, "bg-ink text-white disabled:bg-sheet disabled:text-line-ui")}
      >
        <Plus size={24} />
      </button>
    </div>
  );
}

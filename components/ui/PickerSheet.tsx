"use client";

import { CaretDown, X } from "@phosphor-icons/react";
import { useEffect, useId, useState } from "react";
import { cx } from "./cx";

export type PickerOption = { value: string; label: string; hint?: string; disabled?: boolean };
export type PickerGroup = { label?: string; options: PickerOption[] };

/**
 * Field-looking trigger that opens a bottom sheet of chips (DESIGN.md: sheet 20px top radius, L3).
 * Replaces long native <select> lists (jam, meja) that browsers won't let us style.
 */
export function PickerSheet({
  label,
  placeholder,
  value,
  groups,
  onChange,
  mono,
}: {
  label: string;
  placeholder: string;
  value: string | null;
  groups: PickerGroup[];
  onChange: (value: string) => void;
  mono?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const current = groups.flatMap((g) => g.options).find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-small font-medium text-ink-2">
        {label}
      </span>
      <button
        type="button"
        aria-labelledby={id}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="press flex h-12 items-center justify-between rounded-panel border-[1.5px] border-line-ui bg-white px-4 text-left text-lead"
      >
        <span className={cx(current ? "text-ink" : "text-ink-3", current && mono && "num")}>{current?.label ?? placeholder}</span>
        <CaretDown size={20} className="text-ink-2" aria-hidden />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={label}>
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="relative flex max-h-[75%] flex-col rounded-t-ticket bg-white pb-[env(safe-area-inset-bottom)] shadow-l3">
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <h2 className="font-display text-section font-bold">{label}</h2>
              <button type="button" aria-label="Tutup" onClick={() => setOpen(false)} className="press flex size-11 items-center justify-center rounded-full">
                <X size={24} />
              </button>
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-6">
              {groups.map((g, i) => (
                <section key={g.label ?? i} className="flex flex-col gap-2">
                  {g.label && <h3 className="text-small font-semibold text-ink-2">{g.label}</h3>}
                  <div className="grid grid-cols-3 gap-2">
                    {g.options.map((o) => {
                      const selected = o.value === value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          disabled={o.disabled}
                          aria-pressed={selected}
                          onClick={() => {
                            onChange(o.value);
                            setOpen(false);
                          }}
                          className={cx(
                            "press flex min-h-12 flex-col items-center justify-center rounded-full px-2 text-body font-medium tabular",
                            selected ? "bg-ink text-white" : o.disabled ? "bg-sheet text-line-ui" : "bg-white text-ink shadow-l1",
                          )}
                        >
                          <span className={cx(mono && "num")}>{o.label}</span>
                          {o.hint && <span className={cx("text-caption", selected ? "text-white/80" : "text-ink-3")}>{o.hint}</span>}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

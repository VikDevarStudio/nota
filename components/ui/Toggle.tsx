"use client";

import { useId } from "react";
import { cx } from "./cx";

type Props = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** With a label, renders the Owner setting row (white panel, control right). */
  label?: string;
  helper?: string;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
};

function Switch({
  checked,
  onCheckedChange,
  disabled,
  id,
  describedBy,
  labelledBy,
  ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (c: boolean) => void;
  disabled?: boolean;
  id: string;
  describedBy?: string;
  labelledBy?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cx(
        "press relative h-8 w-[52px] shrink-0 rounded-full transition-colors duration-150",
        checked ? "bg-cobalt" : "bg-line-ui",
        disabled && "opacity-50",
      )}
    >
      <span
        className={cx(
          "absolute left-1 top-1 size-6 rounded-full bg-white transition-transform duration-150",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}

export function Toggle({ checked, onCheckedChange, label, helper, disabled, className, ...rest }: Props) {
  const uid = useId();
  const labelId = `${uid}-l`;
  const helperId = `${uid}-h`;
  if (!label) {
    return (
      <span className={className}>
        <Switch
          id={uid}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          ariaLabel={rest["aria-label"]}
        />
      </span>
    );
  }
  return (
    <div
      className={cx("flex items-center justify-between gap-4 rounded-panel bg-white px-4 py-3 shadow-l1", className)}
    >
      <div className="min-w-0">
        <p id={labelId} className="font-sans text-body font-semibold text-ink">
          {label}
        </p>
        {helper && (
          <p id={helperId} className="font-sans text-small text-ink-2">
            {helper}
          </p>
        )}
      </div>
      <Switch
        id={uid}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        labelledBy={labelId}
        describedBy={helper ? helperId : undefined}
      />
    </div>
  );
}

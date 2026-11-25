import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

type Props = {
  selected?: boolean;
  /** Use mono for table-number chips (table numbers only). */
  mono?: boolean;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

/** 36px visual pill with a 44px hit area. */
export function Chip({ selected, mono, disabled, className, children, type = "button", ...rest }: Props) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-pressed={selected}
      className={cx(
        "press relative inline-flex h-9 shrink-0 items-center justify-center rounded-full px-4 text-small font-medium",
        "before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
        mono ? "font-mono tabular" : "font-sans",
        disabled ? "bg-sheet text-line-ui" : selected ? "bg-ink text-white" : "bg-white text-ink shadow-l1",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

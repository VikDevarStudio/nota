import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "dark" | "destructive";
export type ButtonSize = "default" | "compact";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-cobalt text-white hover:bg-cobalt-dk hover:shadow-cta-hover active:bg-cobalt-pr",
  secondary: "bg-cobalt-lt text-cobalt hover:bg-cobalt-lt-hover",
  dark: "bg-ink text-white hover:bg-ink-hover",
  destructive: "bg-err-tint text-err-tx hover:bg-err-tint-hover",
};

const sizes: Record<ButtonSize, string> = {
  default: "h-12 min-h-12", // min-h: never squashed in scrolling columns, still shares width in rows
  compact: "h-11 min-h-11",
};

type Props = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Renders a Next Link instead of a <button>. */
  href?: string;
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "disabled">;

export function Button({
  variant = "primary",
  size = "default",
  href,
  fullWidth,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: Props) {
  const cls = cx(
    "press inline-flex items-center justify-center gap-2 rounded-full px-6 font-sans text-body font-semibold leading-none tracking-[0.01em]",
    sizes[size],
    fullWidth && "w-full",
    disabled ? "cursor-not-allowed bg-sheet text-line-ui" : variants[variant],
    className,
  );
  if (href && !disabled) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <span aria-disabled="true" className={cls}>
        {children}
      </span>
    );
  }
  return (
    <button type={type} disabled={disabled} className={cls} {...rest}>
      {children}
    </button>
  );
}

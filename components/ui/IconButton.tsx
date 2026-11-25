import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

type Props = {
  "aria-label": string;
  href?: string;
  className?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "aria-label">;

/** Circular 44x44 control (back, close). Pass a 24px Phosphor icon as children. */
export function IconButton({ href, className, children, type = "button", ...rest }: Props) {
  const cls = cx(
    "press inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink shadow-l2",
    className,
  );
  if (href) {
    return (
      <Link href={href} aria-label={rest["aria-label"]} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}

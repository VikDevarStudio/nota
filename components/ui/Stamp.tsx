import type { ReactNode } from "react";
import { cx } from "./cx";

export type StampTone = "ok" | "error";

/** Terminal-state stamp: LUNAS, SELESAI, DIKONFIRMASI (ok); BELUM BAYAR, DIBATALKAN, HABIS (error). */
export function Stamp({
  tone,
  rotate,
  className,
  children,
}: {
  tone: StampTone;
  rotate?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-block rounded-stamp border-2 border-current bg-transparent px-2 py-0.5 font-display text-caption font-bold uppercase leading-none tracking-[0.04em]",
        tone === "ok" ? "text-ok" : "text-err-tx",
        rotate && "-rotate-2",
        className,
      )}
    >
      {children}
    </span>
  );
}

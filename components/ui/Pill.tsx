import type { ReactNode } from "react";
import { cx } from "./cx";

export type PillKind = "baru" | "diproses" | "menunggu" | "buka";

const kinds: Record<PillKind, string> = {
  baru: "bg-hl text-ink",
  diproses: "bg-cobalt-lt text-cobalt",
  menunggu: "bg-sheet text-ink-2",
  buka: "bg-ok-tint text-ok",
};

export function Pill({ kind, className, children }: { kind: PillKind; className?: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-1 font-sans text-caption font-semibold leading-none",
        kinds[kind],
        className,
      )}
    >
      {children}
    </span>
  );
}

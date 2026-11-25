import type { ReactNode } from "react";
import { cx } from "./cx";

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-panel bg-white p-4 shadow-l1", className)}>{children}</div>;
}

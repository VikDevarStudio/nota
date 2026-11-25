import { ArrowLeft } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { cx } from "./cx";
import { IconButton } from "./IconButton";

export function TopBar({
  title,
  backHref,
  onBack,
  right,
  className,
}: {
  title: string;
  /** Renders the back IconButton as a link. */
  backHref?: string;
  /** Client-side handler; only usable from a client component. */
  onBack?: () => void;
  right?: ReactNode;
  className?: string;
}) {
  const showBack = backHref || onBack;
  return (
    <header className={cx("flex h-14 shrink-0 items-center gap-3 px-4", className)}>
      {showBack && (
        <IconButton aria-label="Kembali" href={backHref} onClick={onBack}>
          <ArrowLeft size={24} />
        </IconButton>
      )}
      <h1 className="min-w-0 flex-1 truncate font-display text-section font-bold text-ink">{title}</h1>
      {right}
    </header>
  );
}

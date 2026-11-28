"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children?: ReactNode;
  /** Action buttons (destructive confirm + safe "Kembali"). */
  actions?: ReactNode;
};

/** Absolute full-container overlay (scrim + card), topmost. Escape and scrim click close it. */
export function Dialog({ open, onOpenChange, title, children, actions }: Props) {
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    // A field inside (e.g. a code input) gets focus; otherwise the card itself.
    (cardRef.current?.querySelector("input") ?? cardRef.current)?.focus();
    return () => prev?.focus();
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="absolute inset-0 z-50 flex items-start justify-center bg-ink/50 px-6 pt-[280px]"
      onClick={() => onOpenChange(false)}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onOpenChange(false);
        }}
        className="w-full rounded-ticket bg-white p-5 shadow-l4 outline-none"
      >
        <h2 id={titleId} className="font-display text-section font-bold text-ink">
          {title}
        </h2>
        {children && <div className="mt-2 font-sans text-body text-ink-2">{children}</div>}
        {actions && <div className="mt-5 flex flex-col gap-2">{actions}</div>}
      </div>
    </div>
  );
}

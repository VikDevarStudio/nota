import type { ReactNode } from "react";

/**
 * Bounded screen column: the content area scrolls inside it, so sticky bars and
 * bottom action bars stay put on real phones (<600px) and inside the phone frame.
 */
export function Screen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col max-[599px]:h-dvh">{children}</div>;
}

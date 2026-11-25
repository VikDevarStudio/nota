import { cx } from "./cx";

/**
 * Dashed perforation with half-circle notches at both ends.
 * Notches are painted in `notchClassName` (a bg-* class matching the surface behind the card).
 */
export function TearLine({ notchClassName = "bg-paper", className }: { notchClassName?: string; className?: string }) {
  return (
    <div aria-hidden="true" className={cx("relative h-3 w-full", className)}>
      <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 border-t-[1.5px] border-dashed border-tear" />
      <span className={cx("absolute -left-1.5 top-0 size-3 rounded-full", notchClassName)} />
      <span className={cx("absolute -right-1.5 top-0 size-3 rounded-full", notchClassName)} />
    </div>
  );
}

import { cx } from "./cx";

/** Grey placeholder block that pulses while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-panel bg-sheet", className)} />;
}

/** Page-shaped placeholder: a heading and a few card rows. */
export function SkeletonList({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Memuat" className={cx("flex flex-1 flex-col gap-3 px-4 py-4", className)}>
      <Skeleton className="h-6 w-2/5" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-ticket bg-white p-4 shadow-l1">
          <Skeleton className="size-14 shrink-0" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

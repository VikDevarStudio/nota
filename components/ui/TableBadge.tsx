import { cx } from "./cx";

export function TableBadge({
  number,
  size = "md",
  className,
}: {
  number: number | string;
  size?: "md" | "lg";
  className?: string;
}) {
  const lg = size === "lg";
  return (
    <span
      className={cx(
        "inline-flex flex-col items-start rounded-badge border-2 border-ink px-2.5 py-1 text-ink",
        className,
      )}
    >
      <span className="font-sans text-caption font-medium leading-none">Meja</span>
      <span
        className={cx(
          "font-mono font-semibold leading-none tracking-[-0.02em] tabular",
          lg ? "text-table" : "text-[1.75rem]",
        )}
      >
        {number}
      </span>
    </span>
  );
}

export function BawaPulangBadge({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-badge bg-sheet px-2.5 py-1 font-sans text-small font-semibold text-ink",
        className,
      )}
    >
      Bawa pulang
    </span>
  );
}

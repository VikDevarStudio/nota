import Link from "next/link";
import { cx } from "@/components/ui/cx";

export type ChipOption = { label: string; href: string; selected: boolean };

/** Link chips (same look as ui/Chip): off = white + L1, selected = ink fill, white text. */
export function FilterChips({ label, options }: { label: string; options: ChipOption[] }) {
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto [scrollbar-width:none] px-4 py-1">
      {options.map((o) => (
        <Link
          key={o.label}
          href={o.href}
          replace
          scroll={false}
          aria-current={o.selected ? "true" : undefined}
          className={cx(
            "press relative inline-flex h-9 shrink-0 items-center justify-center rounded-full px-4 font-sans text-small font-medium",
            "before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
            o.selected ? "bg-ink text-white" : "bg-white text-ink shadow-l1",
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

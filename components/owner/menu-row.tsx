"use client";

import Link from "next/link";
import { setMenuItemAvailable } from "@/app/owner/actions";
import type { MenuItem } from "@/lib/data/catalog";
import { formatRupiah } from "@/lib/format";
import { Stamp, Toggle } from "@/components/ui";
import { FormError } from "./form-error";
import { useOptimisticAction } from "./hooks";
import { Thumb } from "./thumb";

/** Owner menu row: thumb, name, price (mono), availability toggle. Tapping the row opens the editor. */
export function MenuRow({ item }: { item: MenuItem }) {
  const { value: available, set, error } = useOptimisticAction(item.is_available, (v) => setMenuItemAvailable(item.id, v));
  return (
    <li className="px-4 py-2">
      <div className="flex min-h-14 items-center gap-3">
        <Link href={`/owner/menu/item/${item.id}`} className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-badge">
          <Thumb url={item.photo_url} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className={`truncate font-sans text-body font-medium ${available ? "text-ink" : "text-ink-3"}`}>{item.name}</span>
            <span className="flex items-center gap-2">
              <span className={`num text-body ${available ? "text-ink" : "text-ink-3"}`}>{formatRupiah(item.price)}</span>
              {!available && <Stamp tone="error">Habis</Stamp>}
            </span>
          </span>
        </Link>
        <Toggle aria-label={`Tersedia: ${item.name}`} checked={available} onCheckedChange={set} />
      </div>
      <FormError message={error} />
    </li>
  );
}

"use client";

import { setRestaurantOpen } from "@/app/owner/actions";
import { Toggle } from "@/components/ui";
import { FormError } from "./form-error";
import { useOptimisticAction } from "./hooks";

/** FR-04: "Restoran buka" setting row. */
export function OpenToggle({ isOpen }: { isOpen: boolean }) {
  const { value, set, error } = useOptimisticAction(isOpen, setRestaurantOpen);
  return (
    <div className="flex flex-col gap-1.5">
      <Toggle
        label="Restoran buka"
        helper={value ? "Pelanggan bisa memesan sekarang." : "Tutup: pelanggan tidak bisa memesan."}
        checked={value}
        onCheckedChange={set}
      />
      <FormError message={error} />
    </div>
  );
}

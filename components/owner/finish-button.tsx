"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { finishSetup } from "@/app/owner/actions";
import { Button } from "@/components/ui";
import { FormError } from "./form-error";

/** Setup step 3 "Selesai": marks setup done (NFR-06) then opens Ringkasan. */
export function FinishButton({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-1.5">
      <FormError message={error} />
      <Button
        fullWidth
        disabled={disabled || pending}
        onClick={() =>
          startTransition(async () => {
            const r = await finishSetup();
            if (r.ok) router.push("/owner/ringkasan");
            else setError(r.error ?? "Gagal menyelesaikan. Coba lagi.");
          })
        }
      >
        {pending ? "Menyelesaikan…" : "Selesai"}
      </Button>
    </div>
  );
}

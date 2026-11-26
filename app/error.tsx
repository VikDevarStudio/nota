"use client";

import { Button } from "@/components/ui";

/** Any server/render error: friendly message + retry instead of Next's default page. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-start justify-center gap-4 px-6">
      <h1 className="font-display text-title font-bold">Ada yang tidak beres</h1>
      <p className="text-body text-ink-2">Mungkin koneksi sedang putus. Coba lagi sebentar.</p>
      <Button onClick={reset}>Coba lagi</Button>
    </main>
  );
}

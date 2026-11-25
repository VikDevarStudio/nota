import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Pesanan" };

async function Greeting() {
  const user = await getCurrentUser();
  return <p className="text-small text-ink-2">Masuk sebagai {user?.email}</p>;
}

// FR-10 placeholder: proves customer auth + role guard. Order status + history arrive in Sprint 2-3.
export default function PesananPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="font-display text-title font-bold">Pesanan</h1>
      <Suspense>
        <Greeting />
      </Suspense>
      <p className="text-body text-ink-2">Belum ada pesanan.</p>
      <form action="/auth/keluar" method="post">
        <Button type="submit" variant="secondary" size="compact">
          Keluar
        </Button>
      </form>
    </main>
  );
}

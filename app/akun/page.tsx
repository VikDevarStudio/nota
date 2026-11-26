import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPanel } from "@/components/auth/account-panel";
import { Loading } from "@/components/customer/loading";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Akun" };

async function Content() {
  return <AccountPanel user={await requireRole("customer", "/akun")} />;
}

export default function AkunPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
      <h1 className="font-display text-title font-bold">Akun</h1>
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </main>
  );
}

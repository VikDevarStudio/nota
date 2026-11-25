import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PaymentSettingsForm } from "@/components/owner/payment-settings-form";
import { TopBar } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Metode pembayaran" };

async function Content() {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup");
  return (
    <div className="px-4 pt-2 pb-6">
      <PaymentSettingsForm initial={r.payment} />
    </div>
  );
}

export default function PembayaranPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <TopBar title="Metode pembayaran" backHref="/owner/pengaturan" className="pt-2" />
      <Suspense>
        <Content />
      </Suspense>
    </main>
  );
}

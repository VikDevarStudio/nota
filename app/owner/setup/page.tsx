import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getMyRestaurant } from "@/lib/data/owner";

async function Router(): Promise<never> {
  const r = await getMyRestaurant();
  if (!r) redirect("/owner/setup/profil");
  if (r.setup_step <= 1) redirect("/owner/setup/menu");
  if (r.setup_step === 2) redirect("/owner/setup/meja");
  redirect("/owner/ringkasan");
}

export default function SetupPage() {
  return (
    <Suspense>
      <Router />
    </Suspense>
  );
}

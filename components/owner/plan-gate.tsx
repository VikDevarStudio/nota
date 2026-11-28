import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getMySubscription } from "@/lib/data/subscription";
import { getMyRestaurant } from "@/lib/data/owner";

/** After the 3-step setup, an outlet that never started a trial or paid must pick a plan first. */
export async function PlanGate({ children }: { children: ReactNode }) {
  const [r, sub] = await Promise.all([getMyRestaurant(), getMySubscription()]);
  if (r && r.setup_step >= 3 && sub?.state === "belum") redirect("/owner/mulai");
  return <>{children}</>;
}

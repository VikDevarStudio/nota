import { Suspense } from "react";
import { RoleGate } from "@/components/role-gate";
import { TabBar, customerTabs } from "@/components/ui";

export default function ReservasiLayout({ children }: LayoutProps<"/reservasi">) {
  return (
    <>
      <RoleGate role="customer">{children}</RoleGate>
      <Suspense fallback={<div className="mt-auto h-16 shrink-0" />}>
        <TabBar items={customerTabs} />
      </Suspense>
    </>
  );
}

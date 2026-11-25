import { Suspense } from "react";
import { RoleGate } from "@/components/role-gate";
import { TabBar, customerTabs } from "@/components/ui";

export default function PesananLayout({ children }: LayoutProps<"/pesanan">) {
  return (
    <>
      <RoleGate role="customer">{children}</RoleGate>
      {/* usePathname() inside TabBar must stream behind Suspense on dynamic routes (/pesanan/[id]). */}
      <Suspense fallback={<div className="mt-auto h-16 shrink-0" />}>
        <TabBar items={customerTabs} />
      </Suspense>
    </>
  );
}

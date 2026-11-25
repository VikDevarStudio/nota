import { RoleGate } from "@/components/role-gate";
import { TabBar, customerTabs } from "@/components/ui";

export default function PesananLayout({ children }: LayoutProps<"/pesanan">) {
  return (
    <>
      <RoleGate role="customer">{children}</RoleGate>
      <TabBar items={customerTabs} />
    </>
  );
}

import { RoleGate } from "@/components/role-gate";
import { TabBar, ownerTabs } from "@/components/ui";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return (
    <>
      <RoleGate role="owner">{children}</RoleGate>
      <TabBar items={ownerTabs} />
    </>
  );
}

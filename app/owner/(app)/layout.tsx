import { PlanGate } from "@/components/owner/plan-gate";
import { RoleGate } from "@/components/role-gate";
import { TabBar, ownerTabs } from "@/components/ui";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return (
    <>
      <RoleGate role="owner">
        <PlanGate>{children}</PlanGate>
      </RoleGate>
      <TabBar items={ownerTabs} />
    </>
  );
}

import { RoleGate } from "@/components/role-gate";

// Setup flow lives outside (app) so there is no tab bar while onboarding (NFR-06).
export default function SetupLayout({ children }: LayoutProps<"/owner/setup">) {
  return <RoleGate role="owner">{children}</RoleGate>;
}

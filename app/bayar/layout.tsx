import { RoleGate } from "@/components/role-gate";

export default function BayarLayout({ children }: LayoutProps<"/bayar">) {
  return <RoleGate role="customer">{children}</RoleGate>;
}

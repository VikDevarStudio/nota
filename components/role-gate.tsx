import { Suspense, type ReactNode } from "react";
import { SkeletonList } from "@/components/ui/Skeleton";
import { requireRole, type Role } from "@/lib/auth";

async function Gate({ role, children }: { role: Role; children: ReactNode }) {
  await requireRole(role);
  return <>{children}</>;
}

/** Server-side role guard (NFR-03). The session read streams in behind Suspense (cacheComponents). */
export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  return (
    <Suspense fallback={<SkeletonList className="pt-10" />}>
      <Gate role={role}>{children}</Gate>
    </Suspense>
  );
}

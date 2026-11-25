import { Suspense, type ReactNode } from "react";
import { requireRole, type Role } from "@/lib/auth";

async function Gate({ role, children }: { role: Role; children: ReactNode }) {
  await requireRole(role);
  return <>{children}</>;
}

function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center" role="status" aria-label="Memuat">
      <span className="size-8 animate-spin rounded-full border-4 border-line border-t-cobalt" />
    </div>
  );
}

/** Server-side role guard (NFR-03). The session read streams in behind Suspense (cacheComponents). */
export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Gate role={role}>{children}</Gate>
    </Suspense>
  );
}

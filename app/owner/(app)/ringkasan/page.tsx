import { CaretRight } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OpenToggle } from "@/components/owner/open-toggle";
import { SETUP_STEPS } from "@/components/owner/setup-header";
import { getCurrentUser } from "@/lib/auth";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Ringkasan" };

async function Summary() {
  const [user, r] = await Promise.all([getCurrentUser(), getMyRestaurant()]);
  if (!r) redirect("/owner/setup");
  const next = Math.min(r.setup_step + 1, 3);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-small text-ink-2">Halo, {user?.fullName ?? user?.email}</p>
        <h1 className="font-display text-title font-bold">{r.name}</h1>
      </div>
      {r.setup_step < 3 && (
        <Link href="/owner/setup" className="press flex items-center gap-3 rounded-panel bg-hl-tint p-4">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-sans text-body font-semibold text-ink">Lengkapi restoranmu</span>
            <span className="font-sans text-small text-warn-tx">
              Langkah {next} dari 3 · {SETUP_STEPS[next - 1]}
            </span>
          </span>
          <CaretRight size={20} className="shrink-0 text-warn-tx" />
        </Link>
      )}
      <OpenToggle isOpen={r.is_open} />
    </div>
  );
}

// Dashboard tiles arrive in Sprint 4 (FR-06).
export default function RingkasanPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <Suspense>
        <Summary />
      </Suspense>
    </main>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, Panel, Pill } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ringkasan" };

async function Summary() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("name, is_open, setup_step")
    .eq("owner_id", user?.id ?? "")
    .maybeSingle();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-small text-ink-2">Halo, {user?.fullName ?? user?.email}</p>
        <h1 className="font-display text-title font-bold">{restaurant?.name ?? "Ringkasan"}</h1>
      </div>
      {restaurant ? (
        <Panel className="flex items-center justify-between">
          <span className="text-body font-semibold">Status restoran</span>
          {restaurant.is_open ? <Pill kind="buka">Buka</Pill> : <Pill kind="menunggu">Tutup</Pill>}
        </Panel>
      ) : (
        <div className="flex flex-col gap-1 rounded-panel bg-hl-tint p-4">
          <p className="text-body font-semibold">Lengkapi restoranmu</p>
          <p className="text-small text-warn-tx">Langkah 1 dari 3 · Profil. Setup lengkap ada di Sprint 2.</p>
        </div>
      )}
      <form action="/auth/keluar" method="post">
        <Button type="submit" variant="secondary" size="compact">
          Keluar
        </Button>
      </form>
    </div>
  );
}

// FR-06 placeholder: proves owner auth + role guard + RLS. Dashboard tiles arrive in Sprint 4.
export default function RingkasanPage() {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pt-6 pb-6">
      <Suspense>
        <Summary />
      </Suspense>
    </main>
  );
}

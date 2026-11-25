import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm, type ProfileDefaults } from "@/components/owner/profile-form";
import { SetupHeader } from "@/components/owner/setup-header";
import { TopBar } from "@/components/ui";
import { getMyRestaurant } from "@/lib/data/owner";

export const metadata: Metadata = { title: "Profil restoran" };

const DEFAULT_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat"];

type Hours = Record<string, { open?: string; close?: string }>;

async function Content({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [{ from }, r] = await Promise.all([searchParams, getMyRestaurant()]);
  const fromSettings = from === "pengaturan";
  const hours = (r?.opening_hours && typeof r.opening_hours === "object" && !Array.isArray(r.opening_hours) ? r.opening_hours : {}) as Hours;
  const days = Object.keys(hours);
  const first = days.length ? hours[days[0]] : undefined;
  const defaults: ProfileDefaults = {
    name: r?.name ?? "",
    address: r?.address ?? "",
    cuisine: r?.cuisine ?? "",
    photoUrl: r?.photo_url ?? null,
    days: days.length ? days : DEFAULT_DAYS,
    open: first?.open ?? "08:00",
    close: first?.close ?? "21:00",
  };
  return (
    <>
      {fromSettings ? <TopBar title="Profil restoran" backHref="/owner/pengaturan" className="-mx-4" /> : <SetupHeader step={1} title="Profil restoran" />}
      <div className="pt-4">
        <ProfileForm
          defaults={defaults}
          returnTo={fromSettings ? "/owner/pengaturan" : "/owner/setup/menu"}
          submitLabel={fromSettings ? "Simpan" : "Simpan dan lanjut"}
        />
      </div>
    </>
  );
}

export default function ProfilPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  return (
    <main className="flex flex-1 flex-col overflow-y-auto px-4 pb-8">
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/customer/loading";
import { ReservationForm } from "@/components/customer/reservation-form";
import { Screen } from "@/components/customer/screen";
import { TopBar } from "@/components/ui";
import { getRestaurantBySlug } from "@/lib/data/catalog";
import type { OpeningHours } from "@/lib/hours";

export const metadata: Metadata = { title: "Reservasi" };

async function Content({ searchParams }: Pick<PageProps<"/reservasi/baru">, "searchParams">) {
  const { r } = await searchParams;
  const restaurant = typeof r === "string" && r ? await getRestaurantBySlug(r) : null;
  if (!restaurant) redirect("/jelajah"); // no restaurant picked: send them to choose one
  return (
    <>
      <TopBar title="Reservasi" backHref={`/r/${restaurant.slug}`} />
      <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-2 pb-6">
        <h2 className="font-display text-title font-bold">{restaurant.name}</h2>
        <ReservationForm restaurantId={restaurant.id} hours={(restaurant.opening_hours ?? {}) as OpeningHours} />
      </main>
    </>
  );
}

export default function ReservasiBaruPage({ searchParams }: PageProps<"/reservasi/baru">) {
  return (
    <Screen>
      <Suspense fallback={<Loading />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

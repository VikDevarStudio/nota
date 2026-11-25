import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/customer/loading";
import { Screen } from "@/components/customer/screen";
import type { PayMethod } from "@/components/customer/pay-method";
import { Button, TopBar } from "@/components/ui";
import { getRestaurantBySlug } from "@/lib/data/catalog";
import { getOrder, latestOf, payState } from "@/lib/data/orders";
import { MAX_PAYMENT_ATTEMPTS } from "@/lib/payments";
import { PayView } from "./view";

export const metadata: Metadata = { title: "Pembayaran" };

async function PayContent({ params, searchParams }: Pick<PageProps<"/bayar/[orderId]">, "params" | "searchParams">) {
  const { orderId } = await params;
  const sp = await searchParams;
  const order = await getOrder(orderId);
  if (!order) notFound();
  if (payState(order) === "lunas") redirect(`/pesanan/${order.id}`);

  if (order.status === "dibatalkan") {
    return (
      <>
        <TopBar title="Pembayaran" backHref={`/pesanan/${order.id}`} />
        <main className="flex min-h-0 flex-1 flex-col items-start gap-4 px-4 pt-2">
          <h2 className="font-display text-section font-bold">Pesanan ini dibatalkan</h2>
          <p className="text-body text-ink-2">{order.cancel_reason ?? "Pesanan sudah tidak bisa dibayar."}</p>
          <Button href={`/pesanan/${order.id}`}>Kembali ke pesanan</Button>
        </main>
      </>
    );
  }

  const restaurant = order.restaurant ? await getRestaurantBySlug(order.restaurant.slug) : null;
  const pay = restaurant?.payment;
  const methods: PayMethod[] = pay?.online_enabled ? (["qris", "transfer", "ewallet"] as const).filter((m) => pay[m]) : [];
  const latest = latestOf(order);
  const returned = typeof sp.order_id === "string" || typeof sp.transaction_status === "string";

  return (
    <PayView
      orderId={order.id}
      code={order.code}
      restaurantName={order.restaurant?.name ?? ""}
      total={order.total}
      methods={methods}
      latest={latest ? { method: latest.method, status: latest.status, redirectUrl: latest.redirect_url, createdAt: latest.created_at } : null}
      attempts={order.payment_attempts}
      maxAttempts={MAX_PAYMENT_ATTEMPTS}
      returned={returned}
    />
  );
}

export default function BayarPage({ params, searchParams }: PageProps<"/bayar/[orderId]">) {
  return (
    <Screen>
      <Suspense fallback={<Loading />}>
        <PayContent params={params} searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

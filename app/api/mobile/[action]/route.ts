import { NextResponse, type NextRequest } from "next/server";
import { cancelMyReservation, checkDeposit, createReservation, payDeposit } from "@/app/reservasi/actions";
import { cancelMyOrder, setOrderStatus } from "@/app/owner/pesanan/actions";
import { setReservationStatus } from "@/app/owner/reservasi/actions";
import { checkPayment, payOrder } from "@/app/bayar/actions";
import { placeOrder } from "@/app/keranjang/actions";
import { deleteAccount, saveProfile } from "@/app/akun/actions";
import { savePaymentSettings } from "@/app/owner/actions";
import { exportMyData } from "@/lib/data/export";
import { getMyRestaurant } from "@/lib/data/owner";
import { checkSubscription, paySubscription, startTrial } from "@/app/owner/langganan/actions";
import { getMySubscription } from "@/lib/data/subscription";
import { bearerToken } from "@/lib/supabase/server";

/* eslint-disable @typescript-eslint/no-explicit-any -- each action validates its own input with zod */
const ACTIONS: Record<string, (b: any) => Promise<unknown>> = {
  placeOrder: (b) => placeOrder(b),
  payOrder: (b) => payOrder(b.orderId, b.method),
  checkPayment: (b) => checkPayment(b.orderId),
  cancelMyOrder: (b) => cancelMyOrder(b.orderId),
  createReservation: (b) => createReservation(b),
  payDeposit: (b) => payDeposit(b.reservationId, b.method),
  checkDeposit: (b) => checkDeposit(b.reservationId),
  cancelMyReservation: (b) => cancelMyReservation(b.reservationId),
  setOrderStatus: (b) => setOrderStatus(b),
  setReservationStatus: (b) => setReservationStatus(b),
  saveProfile: (b) => saveProfile(b),
  deleteAccount: (b) => deleteAccount(b),
  exportData: async () => ({ ok: true, data: await exportMyData() }),
  // Owner bank/e-wallet numbers aren't readable through RLS grants; read/write them server-side.
  getPaymentSettings: async () => ({ ok: true, payment: (await getMyRestaurant())?.payment ?? null }),
  savePaymentSettings: (b) => savePaymentSettings(b),
  getSubscription: async () => ({ ok: true, subscription: await getMySubscription() }),
  paySubscription: (b) => paySubscription(b.method),
  checkSubscription: () => checkSubscription(),
  startTrial: () => startTrial(),
};

/**
 * JSON bridge for the Expo app to the same server logic the web uses (payments need the server key).
 * Bearer-only: requests without a JWT are refused, so browser cookies can't be used for CSRF here.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/mobile/[action]">) {
  const { action } = await params;
  const run = ACTIONS[action];
  if (!run) return NextResponse.json({ ok: false, error: "Aksi tidak dikenal." }, { status: 404 });
  if (!(await bearerToken())) return NextResponse.json({ ok: false, error: "Masuk dulu." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  try {
    return NextResponse.json(await run(body ?? {}));
  } catch (e) {
    // requireRole() redirects when signed out / wrong role; surface that as JSON for the app.
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) {
      return NextResponse.json({ ok: false, error: "Sesi habis atau akses ditolak. Masuk lagi." }, { status: 401 });
    }
    console.error("mobile", action, e);
    return NextResponse.json({ ok: false, error: "Terjadi kendala. Coba lagi." }, { status: 500 });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { verifyNotificationSignature } from "@/lib/midtrans";
import { syncPayment } from "@/lib/payments";

/**
 * Midtrans HTTP notification (FR-13). Set in Midtrans Sandbox dashboard → Settings → Payment → Notification URL:
 *   https://<vercel-domain>/api/payments/webhook
 * The body is only a hint: after verifying the signature we re-read the status from Midtrans (syncPayment).
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, string> | null;
  if (!body || !verifyNotificationSignature(body)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const id = body.order_id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: true, ignored: true }); // not a Nota payment id
  try {
    await syncPayment(id);
  } catch (e) {
    console.error("webhook sync failed", e);
    return NextResponse.json({ ok: false }, { status: 500 }); // Midtrans retries on non-2xx
  }
  return NextResponse.json({ ok: true });
}

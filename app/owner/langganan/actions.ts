"use server";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getMySubscription } from "@/lib/data/subscription";
import { PaymentError, startSubscriptionPayment, syncPayment } from "@/lib/payments";
import { siteUrl } from "@/lib/site";

type Result = { ok: true; redirectUrl?: string | null; status?: string | null } | { ok: false; error: string };

/** Start (or reuse) the bill for the next 30 days; the client opens redirectUrl (Midtrans Snap, sandbox). */
export async function paySubscription(method: "qris" | "transfer" | "ewallet"): Promise<Result> {
  try {
    const user = await requireRole("owner");
    const m = z.enum(["qris", "transfer", "ewallet"]).parse(method);
    const p = await startSubscriptionPayment({ ownerId: user.id, method: m, ownerEmail: user.email, ownerName: user.fullName, siteUrl: await siteUrl() });
    return { ok: true, redirectUrl: p.status === "lunas" ? null : p.redirect_url, status: p.status };
  } catch (e) {
    if (!(e instanceof PaymentError)) console.error("paySubscription", e);
    return { ok: false, error: e instanceof PaymentError ? e.message : "Terjadi kendala. Coba lagi." };
  }
}

/** "Saya sudah bayar": ask Midtrans about the newest open subscription bill. */
export async function checkSubscription(): Promise<Result> {
  const sub = await getMySubscription();
  const open = sub?.history.find((h) => h.status === "belum_bayar");
  if (!open) return { ok: true, status: sub?.history[0]?.status ?? null };
  try {
    return { ok: true, status: (await syncPayment(open.id))?.status ?? open.status };
  } catch {
    return { ok: false, error: "Gagal memeriksa pembayaran. Coba lagi." };
  }
}

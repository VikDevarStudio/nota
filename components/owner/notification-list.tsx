"use client";

import { Bell, CalendarBlank, CreditCard, Receipt, type Icon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/app/notifikasi/actions";
import { formatJam } from "@/lib/format";

export type NotificationItem = { id: string; title: string; body: string | null; link: string | null; read: boolean; created_at: string };

function iconFor(title: string): Icon {
  const t = title.toLowerCase();
  if (t.includes("pesanan")) return Receipt;
  if (t.includes("pembayaran")) return CreditCard;
  if (t.includes("reservasi")) return CalendarBlank;
  return Bell;
}

/** FR-11: owner notification rows inside a white 20px panel (DESIGN.md "Notification row"). */
export function NotificationList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function open(n: NotificationItem) {
    startTransition(async () => {
      if (!n.read) await markNotificationRead(n.id);
      if (n.link && n.link.startsWith("/owner")) router.push(n.link);
      else router.refresh();
    });
  }

  if (items.length === 0) {
    return (
      <div className="rounded-ticket bg-white p-4 shadow-l2">
        <p className="font-sans text-body font-semibold">Belum ada notifikasi</p>
        <p className="font-sans text-small text-ink-2">Pesanan dan pembayaran baru akan muncul di sini.</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-ticket bg-white shadow-l2">
      {items.map((n) => {
        const Ico = iconFor(n.title);
        return (
          <li key={n.id}>
            <button type="button" onClick={() => open(n)} className="press flex min-h-14 w-full items-start gap-3 px-4 py-3 text-left">
              <Ico size={24} className="mt-0.5 shrink-0 text-ink" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-sans text-body font-semibold text-ink">{n.title}</span>
                {n.body && <span className="font-sans text-small text-ink-2">{n.body}</span>}
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="font-sans text-small font-medium text-ink-3 tabular">{formatJam(n.created_at)}</span>
                {!n.read && <span aria-label="Belum dibaca" className="size-2 rounded-full bg-cobalt" />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function MarkAllReadButton({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={() =>
        startTransition(async () => {
          await markAllNotificationsRead("owner");
          router.refresh();
        })
      }
      className="press inline-flex h-11 shrink-0 items-center px-2 font-sans text-body font-semibold text-cobalt disabled:text-line-ui"
    >
      Tandai semua dibaca
    </button>
  );
}

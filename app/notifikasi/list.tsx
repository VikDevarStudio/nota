"use client";

import { Bell, CalendarBlank, CreditCard, Receipt, type Icon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/app/notifikasi/actions";
import { formatJam } from "@/lib/format";

type Item = { id: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string };

function iconFor(title: string): Icon {
  const t = title.toLowerCase();
  if (t.includes("pembayaran")) return CreditCard;
  if (t.includes("pesanan")) return Receipt;
  if (t.includes("reservasi")) return CalendarBlank;
  return Bell;
}

const CUSTOMER_LINK = /^\/(pesanan|reservasi|notifikasi)(\/|\?|$)/;

export function NotifList({ items }: { items: Item[] }) {
  const router = useRouter();
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [, start] = useTransition();
  const isRead = (n: Item) => n.read || readIds.has(n.id);
  const unread = items.filter((n) => !isRead(n)).length;

  function open(n: Item) {
    if (!isRead(n)) setReadIds((s) => new Set(s).add(n.id));
    start(async () => {
      if (!n.read) await markNotificationRead(n.id);
      if (n.link && CUSTOMER_LINK.test(n.link)) router.push(n.link);
      else router.refresh();
    });
  }

  function readAll() {
    setReadIds(new Set(items.map((n) => n.id)));
    start(async () => {
      await markAllNotificationsRead("customer");
      router.refresh();
    });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-title font-bold">Notifikasi</h1>
        {unread > 0 && (
          <button type="button" onClick={readAll} className="press min-h-11 px-1 font-sans text-body font-semibold text-cobalt">
            Tandai semua dibaca
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-body text-ink-2">Belum ada notifikasi.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-ticket bg-white shadow-l1">
          {items.map((n) => {
            const Ic = iconFor(n.title);
            return (
              <li key={n.id}>
                <button type="button" onClick={() => open(n)} className="press flex min-h-14 w-full items-start gap-3 p-4 text-left">
                  <Ic aria-hidden="true" size={24} className="mt-0.5 shrink-0 text-ink" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-sans text-body font-semibold">{n.title}</span>
                    {n.body && <span className="text-small text-ink-2">{n.body}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 pt-0.5">
                    <span className="text-small text-ink-3 tabular">{formatJam(n.createdAt)}</span>
                    {!isRead(n) && <span role="img" aria-label="Belum dibaca" className="size-2 rounded-full bg-cobalt" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

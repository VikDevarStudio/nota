"use client";

import {
  Bell,
  CalendarBlank,
  ChartBar,
  Compass,
  ForkKnife,
  Receipt,
  SlidersHorizontal,
  Table,
  UserCircle,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cx } from "./cx";

export type TabItem = { href: string; label: string; icon: Icon };

export const customerTabs: TabItem[] = [
  { href: "/jelajah", label: "Jelajah", icon: Compass },
  { href: "/pesanan", label: "Pesanan", icon: Receipt },
  { href: "/reservasi", label: "Reservasi", icon: CalendarBlank },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
  { href: "/akun", label: "Akun", icon: UserCircle },
];

export const ownerTabs: TabItem[] = [
  { href: "/owner/ringkasan", label: "Ringkasan", icon: ChartBar },
  { href: "/owner/pesanan", label: "Pesanan", icon: Receipt },
  { href: "/owner/menu", label: "Menu", icon: ForkKnife },
  { href: "/owner/meja", label: "Meja", icon: Table },
  { href: "/owner/pengaturan", label: "Pengaturan", icon: SlidersHorizontal },
];

function TabBarInner({
  items,
  activeHref,
  className,
}: {
  items: TabItem[];
  /** Override pathname matching (used by the showcase page). */
  activeHref?: string;
  className?: string;
}) {
  const pathname = usePathname();
  const current = activeHref ?? pathname;
  return (
    <nav
      aria-label="Navigasi utama"
      className={cx("sticky bottom-0 z-40 mt-auto w-full bg-white pb-[env(safe-area-inset-bottom)] shadow-nav", className)}
    >
      <ul className="flex h-16 items-stretch">
        {items.map(({ href, label, icon: IconCmp }) => {
          const active = current === href || current.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "press flex h-full flex-col items-center justify-center gap-1 font-sans",
                  active ? "text-ink" : "text-ink-3 hover:text-ink",
                )}
              >
                <span
                  className={cx(
                    "flex h-8 w-14 items-center justify-center rounded-full",
                    active && "bg-ink text-white",
                  )}
                >
                  <IconCmp size={24} />
                </span>
                <span className={cx("text-caption leading-none", active ? "font-semibold" : "font-medium")}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type TabBarProps = Parameters<typeof TabBarInner>[0];

/**
 * usePathname() on a dynamic route must stream behind Suspense with cacheComponents,
 * so the bar carries its own boundary (fallback keeps the 64px slot).
 */
export function TabBar(props: TabBarProps) {
  return (
    <Suspense fallback={<div aria-hidden className="mt-auto h-16 w-full shrink-0 bg-white shadow-nav" />}>
      <TabBarInner {...props} />
    </Suspense>
  );
}

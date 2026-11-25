"use client";

import { useSyncExternalStore } from "react";
import { hoursLabel } from "@/lib/hours";

const noop = () => () => {};

/** "Buka sampai 22.00" for today (Asia/Jakarta). Server render uses a static fallback, the client fills in the time. */
export function HoursLabel({ hours, isOpen, className }: { hours: unknown; isOpen: boolean; className?: string }) {
  const label = useSyncExternalStore(
    noop,
    () => hoursLabel(hours, isOpen, new Date()),
    () => (isOpen ? "Buka" : "Tutup"),
  );
  if (!isOpen) return null;
  return <span className={className ?? "font-sans text-caption font-medium text-ok tabular"}>{label}</span>;
}

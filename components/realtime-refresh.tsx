"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Watch = { table: "orders" | "payments" | "notifications" | "reservations"; filter?: string };

/**
 * Re-renders the current server page when watched rows change (Supabase Realtime, RLS-filtered).
 * Example: <RealtimeRefresh watch={[{ table: "orders", filter: `id=eq.${id}` }, { table: "payments", filter: `order_id=eq.${id}` }]} />
 * Renders nothing. Refreshes are debounced so a burst of changes triggers one refresh.
 */
export function RealtimeRefresh({ watch, channel }: { watch: Watch[]; channel: string }) {
  const router = useRouter();
  const key = JSON.stringify(watch);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const list = JSON.parse(key) as Watch[];
    const ch = supabase.channel(channel);
    for (const w of list) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: w.table, ...(w.filter ? { filter: w.filter } : {}) }, () => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => router.refresh(), 300);
      });
    }
    ch.subscribe();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      supabase.removeChannel(ch);
    };
  }, [key, channel, router]);

  return null;
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Watch = { table: "orders" | "payments" | "notifications" | "reservations"; filter?: string };

/**
 * Re-renders the current server page when watched rows change (Supabase Realtime, RLS-filtered).
 * Realtime drops events while the phone sleeps or the tab is hidden, so it also refreshes on
 * return (visibility/online/reconnect) and polls every 15s if the channel errors (e.g. free-tier cap).
 */
export function RealtimeRefresh({ watch, channel }: { watch: Watch[]; channel: string }) {
  const router = useRouter();
  const key = JSON.stringify(watch);
  const shown = useRef(false);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let first = true;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    };
    // Unique topic: a reused name can hand back a channel that is still closing.
    const ch = supabase.channel(`${channel}-${crypto.randomUUID()}`);
    for (const w of JSON.parse(key) as Watch[]) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: w.table, ...(w.filter ? { filter: w.filter } : {}) }, refresh);
    }
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        clearInterval(poll);
        poll = undefined;
        if (!first) refresh(); // reconnected: catch up on missed events
        first = false;
      } else if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT") && !poll) {
        poll = setInterval(() => router.refresh(), 15000);
      }
    });
    const onBack = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("online", refresh);
    if (shown.current) refresh(); // page re-shown after Next kept it alive (Activity)
    shown.current = true;
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("online", refresh);
      supabase.removeChannel(ch);
    };
  }, [key, channel, router]);

  return null;
}

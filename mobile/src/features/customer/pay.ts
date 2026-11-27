import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

const POLL_MS = 4000;
const POLL_MAX_MS = 60_000;

/**
 * While `active`, calls `check` now and every 4 s for up to 60 s (same as the web verify step).
 * `check` returns true to stop. Also checks whenever the app returns to the foreground (back from Midtrans).
 * Returns whether polling timed out without an answer.
 */
export function usePoll(active: boolean, check: () => Promise<boolean>) {
  const [timedOut, setTimedOut] = useState(false);
  const ref = useRef(check);
  useEffect(() => {
    ref.current = check;
  });
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    setTimedOut(false);
    const tick = async () => {
      const stop = await ref.current();
      if (cancelled || stop) return;
      if (Date.now() - started >= POLL_MAX_MS) return setTimedOut(true);
      timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener("change", (s) => s === "active" && void ref.current());
    return () => sub.remove();
  }, [active]);
  return [timedOut, setTimedOut] as const;
}

/** Opens the Midtrans Snap page in an in-app browser. iOS resolves when it is closed; Android resolves right away (usePoll re-checks on return). */
export async function openPayment(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url, { dismissButtonStyle: "close" });
  } catch {}
}

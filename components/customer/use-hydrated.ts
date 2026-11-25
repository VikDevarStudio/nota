"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** false during SSR/hydration, true afterwards (localStorage-backed screens wait for it). */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

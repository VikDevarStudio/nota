import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import type { Restaurant } from "./data";

type Ctx = { restaurant: Restaurant | null | undefined; reload: () => Promise<void>; offline: boolean };
const RestaurantContext = createContext<Ctx>({ restaurant: undefined, reload: async () => {}, offline: false });

/** The signed-in owner's restaurant (null before setup step 1, undefined while loading). */
export const useRestaurant = () => use(RestaurantContext);

/** Restaurant for screens that only render after setup step 1 (setup/menu, tabs, …). */
export function useMyRestaurant() {
  const { restaurant, reload } = useRestaurant();
  return { r: restaurant!, reload };
}

export function RestaurantProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const uid = session?.user.id;
  const [restaurant, setRestaurant] = useState<Restaurant | null | undefined>(undefined);
  const [offline, setOffline] = useState(false);

  const reload = useCallback(async () => {
    if (!uid) return setRestaurant(null);
    const { data, error } = await supabase.from("restaurants").select("*").eq("owner_id", uid).maybeSingle();
    // On a network error keep the last value (or keep loading and retry) instead of bouncing the owner into setup.
    setOffline(!!error);
    if (!error) setRestaurant((data as Restaurant | null) ?? null);
    else setTimeout(() => reloadRef.current(), 3000);
  }, [uid]);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    reload();
  }, [reload]);

  return <RestaurantContext value={{ restaurant, reload, offline }}>{children}</RestaurantContext>;
}

import type { Session } from "@supabase/supabase-js";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { APP } from "./api";
import { supabase } from "./supabase";

export type Profile = { id: string; role: "customer" | "owner"; full_name: string | null; username: string | null; phone: string | null };
type Ctx = {
  loading: boolean;
  session: Session | null;
  /** undefined = still loading for the current session. */
  profile: Profile | null | undefined;
  reloadProfile: () => Promise<void>;
  /** True between a password-reset code and saving the new password (keeps the user on that screen). */
  recovering: boolean;
  setRecovering: (v: boolean) => void;
};

const SessionContext = createContext<Ctx>({ loading: true, session: null, profile: null, reloadProfile: async () => {}, recovering: false, setRecovering: () => {} });
export const useSession = () => use(SessionContext);

/** Keeps the Supabase session + profile in memory; the owner app grants the owner role on sign-in (like the web). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [recovering, setRecovering] = useState(false);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) return setProfile(null);
    setProfile((p) => (p?.id === s.user.id ? p : undefined));
    if (APP === "owner") await supabase.rpc("become_owner");
    const { data } = await supabase.from("profiles").select("id, role, full_name, username, phone").eq("id", s.user.id).maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Defer DB calls out of the auth callback (supabase-js guidance).
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") setTimeout(() => loadProfile(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const reloadProfile = useCallback(() => loadProfile(session), [loadProfile, session]);
  return <SessionContext value={{ loading, session, profile, reloadProfile, recovering, setRecovering }}>{children}</SessionContext>;
}

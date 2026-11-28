import type { Session } from "@supabase/supabase-js";
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cartActions } from "@/features/customer/cart";
import { APP } from "./api";
import { supabase } from "./supabase";

export type Profile = { id: string; role: "customer" | "owner"; full_name: string | null; username: string | null; phone: string | null; terms_accepted_at: string | null };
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

// Persisted so killing the app on "Buat kata sandi baru" reopens that screen instead of the app.
const RECOVERING_KEY = "nota.recovering";
const readRecovering = () => {
  try {
    return localStorage.getItem(RECOVERING_KEY) === "1";
  } catch {
    return false;
  }
};

/** Keeps the Supabase session + profile in memory; the owner app grants the owner role on sign-in (like the web). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [recovering, setRecoveringState] = useState(readRecovering);
  const uidRef = useRef<string | null>(null);

  const setRecovering = useCallback((v: boolean) => {
    setRecoveringState(v);
    try {
      if (v) localStorage.setItem(RECOVERING_KEY, "1");
      else localStorage.removeItem(RECOVERING_KEY);
    } catch {}
  }, []);

  const loadProfile = useCallback(async (s: Session | null): Promise<void> => {
    uidRef.current = s?.user.id ?? null;
    if (!s) return setProfile(null);
    setProfile((p) => (p?.id === s.user.id ? p : undefined));
    if (APP === "owner") await supabase.rpc("become_owner");
    const { data, error } = await supabase.from("profiles").select("id, role, full_name, username, phone, terms_accepted_at").eq("id", s.user.id).maybeSingle();
    // null means "no profile yet" (→ lengkapi-profil), so a network error must not produce it: keep waiting and retry.
    if (error) {
      setTimeout(() => uidRef.current === s.user.id && loadProfile(s), 3000);
      return;
    }
    if (uidRef.current === s.user.id) setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (!data.session) setRecovering(false);
      await loadProfile(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Same render as the session, so the navigator never sees a new user with the old/null profile.
      setProfile((p) => (s ? (p?.id === s.user.id ? p : undefined) : null));
      if (event === "SIGNED_OUT") {
        cartActions.clear();
        setRecovering(false);
      }
      // Defer DB calls out of the auth callback (supabase-js guidance).
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED" || event === "PASSWORD_RECOVERY") setTimeout(() => loadProfile(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile, setRecovering]);

  const reloadProfile = useCallback(() => loadProfile(session), [loadProfile, session]);
  return <SessionContext value={{ loading, session, profile, reloadProfile, recovering, setRecovering }}>{children}</SessionContext>;
}

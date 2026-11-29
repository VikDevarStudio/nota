import "server-only";
import { redirect } from "next/navigation";
import { type Amr, isRecent, lastSignIn } from "@/lib/reauth";
import { bearerToken, createClient } from "@/lib/supabase/server";

export type Role = "customer" | "owner";

/** Which app this deployment is: "customer", "owner", or unset = both (local dev). */
export const APP = process.env.NEXT_PUBLIC_APP as "customer" | "owner" | undefined;
export type CurrentUser = { id: string; email: string | null; role: Role; fullName: string | null; username: string | null; phone: string | null; termsAccepted: boolean; authAt: number };

/** Data Access Layer: the one place that reads the session. Must be called inside <Suspense>. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  // Verifies the JWT signature; a malformed bearer token throws, which simply means "not signed in".
  const { data: claims } = await supabase.auth.getClaims((await bearerToken()) ?? undefined).catch(() => ({ data: null }));
  const sub = claims?.claims?.sub;
  if (!sub) return null;
  const { data: profile } = await supabase.from("profiles").select("role, full_name, username, phone, terms_accepted_at").eq("id", sub).single();
  return {
    id: sub,
    email: (claims.claims.email as string | undefined) ?? null,
    role: (profile?.role as Role | undefined) ?? "customer",
    fullName: profile?.full_name ?? null,
    username: profile?.username ?? null,
    phone: profile?.phone ?? null,
    termsAccepted: Boolean(profile?.terms_accepted_at),
    authAt: lastSignIn(claims.claims.amr as Amr | undefined),
  };
}

/**
 * Redirects to /masuk when signed out. Every account can use the customer app (an owner can order too);
 * the owner app needs role "owner" (granted on owner-app sign-in, see /auth/confirm).
 */
export async function requireRole(role: Role, next = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk?next=${encodeURIComponent(next)}`);
  if (!user.username) redirect("/lengkapi-profil"); // name + username before ordering or running a restaurant
  if (role === "owner" && user.role !== "owner") redirect("/owner/daftar");
  return user;
}

export const recentlySignedIn = (u: CurrentUser) => isRecent(u.authAt);

export function homeFor(role: Role) {
  return role === "owner" ? "/owner/ringkasan" : "/jelajah";
}

/** Only same-site relative paths are allowed as post-login targets (no open redirect). */
export function safeNext(next: string | null | undefined): string | null {
  // Whitespace/backslash are rejected: the URL parser drops tabs ("/<TAB>/evil.com" -> //evil.com).
  if (!next || !next.startsWith("/") || /[\s\\]/.test(next)) return null;
  try {
    const u = new URL(next, "http://x");
    return u.origin === "http://x" && !next.startsWith("//") ? u.pathname + u.search + u.hash : null;
  } catch {
    return null;
  }
}

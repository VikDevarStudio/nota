import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import type { Database } from "@/lib/database.types";
import { assertSupabaseEnv, SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/** Mobile app requests carry the Supabase JWT as "Authorization: Bearer <token>" (no cookies). */
export async function bearerToken(): Promise<string | null> {
  const auth = (await headers()).get("authorization");
  return auth?.startsWith("Bearer ") ? auth.slice(7) : null;
}

/**
 * Server client bound to the request cookies (Server Components, Server Actions, Route Handlers).
 * Reads cookies, so with cacheComponents it must run inside a <Suspense> boundary.
 */
export async function createClient() {
  const cookieStore = await cookies(); // first: marks the render as request-time before anything can throw
  // Supabase reads the clock (token expiry). io() keeps that out of every prerender, incl. per-session prefetch shells.
  await io();
  assertSupabaseEnv();
  const token = await bearerToken();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // Bearer mode (mobile): the JWT authorizes PostgREST/RLS and cookies are ignored entirely.
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    cookies: {
      getAll() {
        return token ? [] : cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        if (token) return;
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there. proxy.ts refreshes the session.
        }
      },
    },
  });
}

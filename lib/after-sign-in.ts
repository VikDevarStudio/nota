import "server-only";
import { APP, safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Where to go after a successful sign-in; owner app sign-in grants the owner role. */
export async function afterSignIn(nextRaw?: string): Promise<string> {
  const next = safeNext(nextRaw);
  const toOwner = APP === "owner" || (!APP && next?.startsWith("/owner"));
  const supabase = await createClient();
  if (toOwner) await supabase.rpc("become_owner");
  const to = toOwner ? (next?.startsWith("/owner") ? next : "/owner/ringkasan") : next && !next.startsWith("/owner") ? next : "/jelajah";
  const { data: claims } = await supabase.auth.getClaims();
  const { data: profile } = await supabase.from("profiles").select("username").eq("id", claims?.claims?.sub ?? "").maybeSingle();
  return profile?.username ? to : `/lengkapi-profil?next=${encodeURIComponent(to)}`;
}

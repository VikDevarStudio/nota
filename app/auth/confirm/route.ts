import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { APP, safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Magic link landing: PKCE `code` (default) or `token_hash` (custom email template).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"));

  const supabase = await createClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : { error: new Error("missing code") };

  if (error) return NextResponse.redirect(new URL("/masuk?error=link", origin));

  // Signing in to the owner app (or heading to /owner) makes the account an owner; it keeps the customer app too.
  const toOwner = APP === "owner" || (!APP && next?.startsWith("/owner"));
  if (toOwner) await supabase.rpc("become_owner");
  const to = toOwner ? (next?.startsWith("/owner") ? next : "/owner/ringkasan") : next && !next.startsWith("/owner") ? next : "/jelajah";
  return NextResponse.redirect(new URL(to, origin));
}

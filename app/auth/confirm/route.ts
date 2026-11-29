import { NextResponse, type NextRequest } from "next/server";
import { afterSignIn } from "@/lib/after-sign-in";
import { safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Google OAuth landing (PKCE `code`, bound to this browser's verifier cookie). Email uses typed codes, so no token_hash links:
// accepting one would let an attacker log a victim's browser into the attacker's account (login CSRF).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  const supabase = await createClient();
  const { error } = code ? await supabase.auth.exchangeCodeForSession(code) : { error: new Error("missing code") };

  if (error) return NextResponse.redirect(new URL("/masuk?error=link", origin));

  const to = await afterSignIn(next ?? undefined);
  return NextResponse.redirect(new URL(to, origin));
}

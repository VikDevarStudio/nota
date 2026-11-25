import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { homeFor, safeNext, type Role } from "@/lib/auth";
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

  const { data: claims } = await supabase.auth.getClaims();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", claims?.claims?.sub ?? "").single();
  const role = (profile?.role as Role | undefined) ?? "customer";
  // An owner always lands in the Owner app; customers go back to where they were.
  const to = role === "owner" && !next?.startsWith("/owner") ? homeFor(role) : (next ?? homeFor(role));
  return NextResponse.redirect(new URL(to, origin));
}

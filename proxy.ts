import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase session cookie on every navigation and does the optimistic
// "must be signed in" redirect. Role checks (owner vs customer) happen on the server
// in lib/auth.ts, close to the data; RLS is the final guard.
// Two deployments of this codebase: NEXT_PUBLIC_APP=customer | owner (unset = both, local dev).
const APP = process.env.NEXT_PUBLIC_APP;
const OWNER_APP_PATHS = /^\/(owner|masuk|auth|api|lengkapi-profil|legal|unduh)(\/|$)/;

const PROTECTED = [/^\/owner(?!\/daftar)(\/|$)/, /^\/pesanan(\/|$)/, /^\/reservasi(\/|$)/, /^\/notifikasi(\/|$)/, /^\/(akun|lengkapi-profil)(\/|$)/, /^\/masuk\/sandi-baru/, /^\/bayar(\/|$)/];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });

  const { pathname: path } = request.nextUrl;
  if (process.env.NODE_ENV === "production" && path.startsWith("/dev")) return new NextResponse(null, { status: 404 });
  const wrongApp = APP === "owner" ? !OWNER_APP_PATHS.test(path) : APP === "customer" && /^\/owner(\/|$)/.test(path);
  if (wrongApp) return NextResponse.redirect(new URL(APP === "owner" ? "/owner/ringkasan" : "/", request.url));

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && PROTECTED.some((re) => re.test(pathname))) {
    const to = request.nextUrl.clone();
    to.pathname = "/masuk";
    to.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|photos/|icon.svg|manifest.webmanifest|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)"],
};

# Nota: architecture summary (security-audit, run 1)

Source ref: `c758eae` on branch `t-minus-audit`, clean worktree. Profile: `quick`. Execution: source review only (no target code was run, see REPORT.md).

## 1. Product, principals, protected resources
Nota is a restaurant ordering and reservation platform (student project, IF350). One codebase serves two web deployments (customer app and owner app, chosen by `NEXT_PUBLIC_APP`) and two Expo Android apps.

- **Guest (anon)**: browses restaurants, menus, tables (public catalogue).
- **Customer (authenticated)**: places orders, pays (Midtrans sandbox), makes reservations and pays deposits, cancels own unpaid orders and reservations, edits own profile, exports and deletes own account.
- **Owner (authenticated, role `owner`)**: any account becomes an owner by signing in to the owner app (`become_owner()`). Runs exactly one restaurant: menu, tables, photos, payment settings (bank numbers), order and reservation status, subscription (sandbox).
- **Service role (server only)**: payment engine and webhook (`lib/payments.ts`, `lib/supabase/admin.ts`), account deletion.
- **Midtrans**: signed webhook; status is always re-read from the Midtrans API.

Protected resources: other customers' orders, reservations, payments, profiles and notifications; restaurants' data and bank details; payment state (paid or not); subscription state; accounts.

## 2. Comparable baseline
Typical Supabase + Next.js apps: authorization lives in Postgres RLS, column grants and SECURITY DEFINER functions, and clients talk to PostgREST directly with the anon key plus user JWT. Nota follows this pattern; the direct PostgREST path is the main attack surface, not the Next.js routes.

## 3. Stack and limits
Next.js 16 (App Router, server actions, `proxy.ts`), `@supabase/ssr`, Supabase Postgres (RLS, pg_cron), Storage bucket `menu-photos`, Supabase Auth (password, email OTP, Google), Midtrans Snap sandbox, Expo SDK 58 / Expo Router. Offline limits: no OS-enforced sandbox on this Windows host, so no build, test, or PGlite run was executed in this audit. Deployment facts (Supabase dashboard auth settings, installed email templates, CAPTCHA, Vercel env) are not in source.

## 4. Entry surfaces and key paths
- PostgREST tables and RPCs, called directly by web and mobile clients (`supabase/migrations/*.sql`).
- Next.js server actions (`app/**/actions.ts`) and the Bearer-only JSON bridge `app/api/mobile/[action]/route.ts` that dispatches to the same actions.
- Midtrans webhook `app/api/payments/webhook/route.ts` -> `lib/payments.ts#syncPayment` (service role).
- Auth: `app/masuk/actions.ts`, `app/auth/confirm/route.ts`, `lib/after-sign-in.ts`; Supabase Auth email templates `supabase/templates/*.html`.
- Data export `app/api/akun/ekspor/route.ts`, account deletion `app/akun/actions.ts`.
- Storage uploads (`app/owner/actions.ts#uploadPhoto`, `mobile/src/features/owner/photo.tsx`).
- Mobile deep link `mobile/src/app/auth.tsx` (PKCE code exchange), on-device session storage `mobile/src/lib/supabase.ts`.

## 5. Trust boundaries and strongest controls
- Anon/customer vs other customers: RLS on every table (`orders_select`, `payments_select`, `notifications_select`, `profiles_select_own`), column-level grants, and status triggers (`guard_order_update`, `guard_reservation_update`, latest in migration 12).
- Customer vs restaurant: `create_order` computes prices server-side; `create_reservation` validates slots; deposit credit is single-use via a unique index.
- Owner vs other owners: `is_restaurant_owner()` in write policies, storage policy on the `<restaurant_id>/` folder, insert column whitelist (migration 12), billing columns not client-writable (migration 17), bank columns not selectable (migration 12).
- Server vs client for payments: service-role code re-checks ownership before every bill (`lib/payments.ts`), and amounts come from the database.
- Webhook: SHA-512 signature with timing-safe compare, then a server-side status re-read.
- Session: `getClaims()` verifies the JWT; the mobile bridge requires a Bearer token and ignores cookies; deletion requires a sign-in within 15 minutes (`lib/reauth.ts`).

## 6. Starting paths
`supabase/migrations/`, `supabase/templates/`, `lib/payments.ts`, `lib/midtrans.ts`, `lib/auth.ts`, `lib/supabase/`, `app/api/`, `app/auth/`, `app/**/actions.ts`, `lib/data/`, `proxy.ts`, `next.config.ts`, `mobile/src/lib/`, `mobile/src/app/auth.tsx`, `mobile/src/features/`.

## 7. Prior coverage
No prior `coverage-ledger.json` or `findings.json` from this skill exists. `LAUNCH_AUDIT_REPORT.md` (t-minus passes, a manual 3-reviewer checklist audit, PGlite RLS tests) was read as context only. Its fixes were re-checked in current source, not carried as records.

## 8. Companion selection
- `DATA-ISOLATION-AND-LIFECYCLE.md`: multi-tenant RLS, export and deletion.
- `WEB-PROTOCOL-AND-AUTH.md`: cookie sessions, auth callback route, Bearer bridge.
- `DESKTOP-MOBILE-AND-LOCAL-IPC.md`: custom-scheme OAuth callback and on-device session.
- `CLIENT-SIDE.md`: notification link navigation and owner-controlled image URLs.
- Not selected: `AI-AND-LLM.md` (no AI features), `MEMORY-SAFETY-AND-BINARY.md` (no native code in repo), `PROTOCOLS-RPC-AND-MESSAGING.md` (no custom protocol), `SUPPLY-CHAIN-AND-RELEASE.md` and `CLOUD-AND-DEPLOYMENT.md` (deployment config not in repo beyond `eas.json`/`next.config.ts`; covered by the Obvious-things unit), `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md` (quick profile; rate limits noted as hardening).

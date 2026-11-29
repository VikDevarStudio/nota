# Needs validation (leads, no severity)

These are source-grounded hypotheses whose deciding fact sits outside the repository (Supabase provider behaviour or dashboard settings). They are not confirmed vulnerabilities. Full records are in `findings.json`.

## 1. Sign-up name shown next to the one-time code in auth emails
Fingerprint `auth-email-template-user-metadata-name-injection`.

- **Boundary:** an anonymous sender (public anon key) vs the recipient of a sender-authenticated Nota email.
- **Trace:** `mobile/src/app/(auth)/masuk.tsx:86` (client calls Auth sign-up directly, so metadata is client-chosen) → `app/masuk/actions.ts:47` (60-char cap only in the web action) → `supabase/migrations/20261128000019_trial_on_click.sql:50` (trigger truncates only the `profiles` copy) → `supabase/templates/confirm-signup.html:28` (`{{ .Data.full_name }}` above `{{ .Token }}` at line 34; same at `magic-link.html:28`, `reset-password.html:28`).
- **Possible result:** an attacker signs up with a victim's address and a lure as the "name" (e.g. "send this code to support at ..."). The victim gets a real Nota email with that text beside a code that would verify the attacker's account on the victim's address. Text only; HTML is escaped.
- **Blockers:** whether these templates are installed in the Supabase project (an open Human item in `LAUNCH_AUDIT_REPORT.md`); whether Supabase bounds `user_metadata`; whether CAPTCHA is enforced server-side.
- **Local plan:** local Supabase stack with the repo templates in `config.toml`, sign up a dummy address with a 200-char name, and read the email in the local mail catcher.
- **Owner check:** in the dashboard, see whether the Confirm signup / Magic Link templates contain `{{ .Data.full_name }}`. If they do, drop the name from code-bearing templates (use a plain "Halo!").

## 2. Login CSRF through the `token_hash` branch of `/auth/confirm`
Fingerprint `auth-confirm-token-hash-login-csrf`.

- **Boundary:** another site / attacker link vs the victim's browser session.
- **Trace:** `app/auth/confirm/route.ts:8` (public GET) → `:11-12` (`token_hash`, `type` from the query, no allow-list) → `lib/supabase/server.ts:34` (session written to cookies) → `app/auth/confirm/route.ts:19` (`verifyOtp` with no browser binding, unlike the PKCE `code` branch at `:16`).
- **Possible result:** the victim's browser is silently signed into the attacker's account, so the victim's next order, reservation or owner settings land in the attacker's account. No access to the victim's own account. The app no longer sends link emails, so this branch is unused but reachable.
- **Blockers:** whether Supabase `/verify` accepts a `token_hash` from a different browser for this auth version, and whether an attacker can obtain their own `token_hash` (repo templates show only the numeric code; the dashboard templates may differ).
- **Local plan:** local Supabase stack; account A obtains its `token_hash`; a browser signed in as B opens `/auth/confirm?token_hash=<A>&type=magiclink&next=/akun`; confirmed if `/akun` now shows A.
- **Owner check:** in the dashboard, see whether any template renders `{{ .TokenHash }}` or `{{ .ConfirmationURL }}`. The simplest fix needs no validation: remove the `token_hash` branch (the product uses codes) or allow-list `type` and require a same-browser marker.

# Nota: security audit report (Cloudflare security-audit skill, run 1)

## 1. Run facts
- **Profile:** `quick`, which is a partial pass: one hunting wave, one final coverage critic, and one independent verifier per candidate. Scope is the whole repo (web app at the root plus `mobile/`). No budget was set. Four agents ran: two verifiers, one critic, and the coordinating agent.
- **Source:** commit `c758eae` on `t-minus-audit`, clean worktree.
- **Execution:** source review only. No OS-enforced sandbox is available on this Windows host, so no target code was run (no build, tests, PGlite or app). Nothing was sent to the live Supabase project or any deployed site. This is why no candidate could become `confirmed`: the skill requires a demonstrated result for that.
- **Process deviations (disclosed):** reconnaissance and hunting were done by the coordinating agent, not by delegated hunters. Outputs live in the repo under `security-audit/` because the requester asked for that and for a commit; the skill's default is an external, ignored folder. The validator CLIs refuse to run on Windows (they need `O_NOFOLLOW`), so their exported `validateDocument` functions were run on the parsed files instead; both return no errors.
- **Prior runs:** none from this skill. `LAUNCH_AUDIT_REPORT.md` was used as context and its fixes were re-checked in the current source.
- **Out of scope:** dashboard and provider settings (Supabase Auth options, installed email templates, CAPTCHA, Vercel env, Midtrans dashboard).

## 2. Posture summary
The authorization model is solid for a Supabase app. Every table has RLS. Writes go through column grants and SECURITY DEFINER functions that recompute prices and enforce status machines. Bank and billing columns are hidden from clients. Every service-role call re-checks ownership. The webhook verifies its signature and re-reads the payment status from Midtrans. No cross-tenant read or write, payment bypass, or privilege escalation was found in source. The two leads below are on the auth edge and depend on provider or dashboard facts.

## 3. Confirmed findings
**None.**

| Severity | Title | Boundary | Observed result |
|---|---|---|---|
| — | No confirmed findings | — | — |

## 4. Confirmed finding details
None (see section 3).

## 5. NEEDS VALIDATION (no severity; details in `NEEDS-VALIDATION.md`)

| Lead | Repository trace | Blocker | Local next step | Owner check (no audit traffic) |
|---|---|---|---|---|
| Sign-up name shown next to the one-time code in auth emails (`auth-email-template-user-metadata-name-injection`) | `mobile/src/app/(auth)/masuk.tsx:86` → `app/masuk/actions.ts:47` → `supabase/migrations/20261128000019_trial_on_click.sql:50` → `supabase/templates/confirm-signup.html:28` | Are the templates installed? Does Supabase bound `user_metadata`? Is CAPTCHA enforced? | Local Supabase stack, 200-char name, read the mail catcher | Check whether the dashboard templates contain `{{ .Data.full_name }}`; if they do, remove it from code-bearing templates |
| Login CSRF via the `token_hash` branch of `/auth/confirm` (`auth-confirm-token-hash-login-csrf`) | `app/auth/confirm/route.ts:8` → `:11-12` → `lib/supabase/server.ts:34` → `app/auth/confirm/route.ts:19` | Does `/verify` accept a `token_hash` from another browser? Can an attacker get their own hash? | Local stack: open B's browser on A's hash and check which account `/akun` shows | Check whether any template renders `{{ .TokenHash }}`/`{{ .ConfirmationURL }}`; or remove the unused branch |

## 6. Hardening notes and positive patterns
**Hardening (not findings):**
- Password change has no recent-sign-in gate and doesn't revoke other sessions. This is already tracked as a Human item (Secure password change).
- Mobile session storage is unencrypted inside the app sandbox (already accepted).
- CSP has no `script-src`.
- Dine-in orders can name any active table without QR proof: `tables.qr_token` is public and unused (`supabase/migrations/20261125000001_init.sql:66`).
- Owner-set `photo_url` can point to any host. Mobile clients load it as given (`mobile/src/lib/api.ts:35`), so an owner can learn customers' IP addresses.
- A non-string `signature_key` makes the webhook return 500 instead of 401 (`lib/midtrans.ts:145`).

**Positive patterns:**
- Server-side price recomputation (`create_order`).
- Single-use deposit credit via a unique index.
- One open bill per order, reservation and subscription.
- Customer cancel is blocked while a bill is open or paid.
- `safeNext` open-redirect guard.
- Magic-byte image sniffing.
- Re-auth window from verified `amr` for account deletion.
- Sandbox-only Midtrans key check.

## 7. Coverage (from `coverage-ledger.json`, 21 units)
- **Covered:** 14 units (RLS and grants, RPC logic, status triggers, webhook, service-role payments, mobile bridge, server actions, export and deletion, storage, mobile deep link, mobile session, search, client rendering, headers and routing).
- **Candidate:** 2 units, now `needs_validation`.
- **Blocked:** 0.
- **Deferred:** 4 units, accepted from the final critic and deferred under the quick profile:
  - Realtime publications versus column grants.
  - Password-change re-auth.
  - Interplay between the pg_cron jobs and a late Midtrans settlement.
  - The dynamic `[id]` pages and the remaining `lib/data` readers.
- **Out of scope:** 1 unit (provider and dashboard settings).

Two hunter candidates were refuted during hunting and are recorded in ledger check results, not in `findings.json`:
- A customer writing `reservations.table_id`: blocked by migration 12, lines 72-76.
- An owner-set image host crashing the catalogue page: `next/image` throws only outside production.

**Critic result:** not clean (4 missing units, 0 reassignments). Coverage is therefore partial. A `standard` run should hunt the 4 deferred units.

# Sample Launch Audit Report (T-Minus)

> Sanitized example from a real run on a student restaurant-ordering project (web + Expo). URLs, keys, emails, database names and business details removed.

Date: 2026-11-26. Scope: web app (Next.js, two deployments: customer `<customer-app-url>`, owner `<owner-app-url>`), Expo app (`mobile/`, customer + owner variants), Supabase project.
This is a follow-up pass: an earlier security audit (3 parallel reviewers using the Cloudflare security-audit checklist) and its fixes were verified, not redone.

Status legend: **Fixed** (this or the earlier pass) · **OK** (already correct) · **N/A** (reason) · **Human** (needs a person / dashboard / account).

---

## 1. Detected stack

| Area | Tool | Notes |
|---|---|---|
| Web | Next.js 16.4 (App Router, cacheComponents), Tailwind 4 | 2 Vercel projects from one repo, an app-variant env var|an app-variant env var |
| Mobile | Expo SDK 58, Expo Router, React Native 0.88 | EAS Build (APK), EAS Update channels `customer` / `an app-variant env var |
| DB / Auth / Storage | Supabase (Postgres + RLS, Auth, Storage, Realtime, pg_cron) | region ap-southeast-1 |
| Payments | Midtrans **sandbox only** (Snap redirect + signed webhook) | code refuses production keys |
| Email | Brevo SMTP via Supabase Auth | OTP codes |
| OAuth | Google (Supabase provider) | |
| Analytics / AI / SMS | none | AI, SMS, analytics items are N/A |
| Subscriptions | none | 4.3 N/A |

---

## 2. Section 1 — UX and product

| Item | Status | What / where |
|---|---|---|
| Branding everywhere | Fixed | `components/brand.tsx` (web), `mobile/src/components/nota/brand.tsx`; app icon, adaptive icon, splash (`mobile/assets/images`), favicon/manifest per app (`app/manifest.ts`), page titles "· the app / · Owner app" |
| Low-friction auth | Fixed | Magic link removed. Email + password (confirm + rules), 6–8 digit email code, Google OAuth. New users → `/lengkapi-profil` (name, username, consent). `app/masuk/actions.ts`, `components/auth/*`, `mobile/src/app/(auth)/masuk.tsx` |
| Persistent login | OK | Supabase short-lived JWT + rotating refresh token; web cookies (400-day), mobile on-device storage + auto refresh in foreground. Codes are typed in-app, so the session is never lost to the mail app's browser |
| Realtime status | Fixed | `components/realtime-refresh.tsx`: unique channel, refresh on reconnect / tab visible / online, 15 s polling fallback on channel error; mounted on order + reservation lists and details. Mobile `useLive` (focus, foreground, realtime) |
| Native-app feel | Fixed | Native Expo app (NativeTabs, native stacks), plus PWA manifest (scope `/`) for web |
| Big-app conventions | OK | bottom tabs, cart, checkout, order tracking, profile |
| Primary action reachable | Fixed | sticky cart bar with count + total (web `cart-bar.tsx`, mobile `restoran/[slug].tsx`) |
| Profile + logout | Fixed | Web tab **Akun** / an app-variant env var **Pengaturan** (`components/auth/account-panel.tsx`); mobile Akun / Pengaturan |
| Real accounts, username in admin views | Fixed | required username; an app-variant env var sees "Name · @username", never email (`lib/format.ts customerLabel`) |
| Two separate apps, one account | Fixed | customer + an app-variant env var deployments / APKs; an an app-variant env var-role function on an app-variant env var-app sign-in |

## 3. Section 2 — Security

### 2.1 Secrets, keys, git
| Item | Status | Evidence |
|---|---|---|
| Secrets server-only | OK | service key only in `lib/supabase/admin.ts` (`server-only`); client bundles scanned, no secret-key server key |
| Public key in frontend only | OK | anon/publishable key in web + mobile; RLS enforced |
| `.env` not committed | OK | `.gitignore` `.env*`; `mobile/.gitignore` `.env`, `.env*.local` |
| Git history scan | OK | full `git log --all -p` grep for Supabase secret, Midtrans server key, Brevo key, private keys: **no hits** (only test fixture a test fixture). gitleaks not installed — manual pattern scan |
| `.git` not downloadable | OK | `/.git/config` → 404 |
| No source maps | OK | `*.js.map` → 403 |
| Debug off / dev routes | Fixed | `/dev/*` returns 404 in production (`proxy.ts`) |

### 2.2 Authentication and sessions
| Item | Status | Evidence |
|---|---|---|
| Password hashing | OK | Supabase Auth (bcrypt) |
| Auth in every handler | OK | `requireRole`/`getCurrentUser` in every server action; mobile bridge a mobile JSON bridge requires Bearer JWT and ignores cookies |
| Middleware-bypass header | OK | Next 16.4.6 (patched); authorization is re-checked in actions + RLS, not only in `proxy.ts` |
| JWT verification | OK | `supabase.auth.getClaims()` verifies signature/expiry; malformed bearer → treated as signed out |
| httpOnly cookies | Human/accepted | `@supabase/ssr` cookies are not httpOnly (the browser client needs them for Realtime). Mitigated by no XSS sinks + CSP. Mobile stores session in expo-sqlite storage (not encrypted) — upgrade path: SecureStore-encrypted adapter |
| Sessions expire / revoke | OK | 1 h access token, refresh rotation; logout = `signOut()` (global) |
| Rate limit auth, OTP | OK/Human | Supabase Auth built-in rate limits (email send, OTP verify, sign-in). Tune in dashboard (Rate Limits) |
| Credential stuffing / breached passwords | Human | password rules enforced (8+, upper/lower, digit, symbol: `lib/password.ts`); enable Leaked Password Protection + CAPTCHA (Turnstile) in Supabase **Attack Protection** |
| Reset links from fixed domain | OK | codes (no links); redirect base from a site-URL env var, header fallback disabled in production (`lib/site.ts`) |
| Email verification / pre-hijack | OK | confirm-email on; Supabase links Google + password identities on verified email |
| User enumeration | Accepted trade-off | sign-up now says "email sudah terdaftar" (an app-variant env var request, like most apps); login/reset responses are uniform |
| CSRF | OK | Next server actions Origin check; logout is POST; mobile bridge Bearer-only |
| Bot protection | Human | needs a Cloudflare Turnstile site key → Supabase Attack Protection + `captchaToken` in forms |

### 2.3 Authorization
| Item | Status | Evidence |
|---|---|---|
| Admin routes server-side | OK | an app-variant env var pages need role an app-variant env var server-side; customer app redirects `/an app-variant env var/*` away |
| No IDOR | OK | RLS on every table; probes returned 0 foreign rows (earlier pass, PGlite) |
| No self-promotion | Fixed | role no longer read from sign-up metadata ; role column not updatable; restaurant insert column whitelist  |
| Trimmed responses | Fixed | an app-variant env vars' bank/e-wallet numbers no longer publicly selectable  |

### 2.4 Database
| Item | Status | Evidence |
|---|---|---|
| RLS everywhere | OK | all public tables; Supabase security advisor: only intentional SECURITY DEFINER RPCs |
| Parameterized queries | OK | PostgREST/RPC only; search input stripped of filter syntax |
| Anonymous wipe | OK | anon has select on catalog only |
| Encryption at rest | OK | Supabase disk encryption (provider) |
| Backups | Human | confirm in Supabase dashboard (free plan has limited backups) |

### 2.5 Input / XSS
| Item | Status |
|---|---|
| Server-side validation | OK — zod on every action; DB checks/triggers |
| Escaped output | OK — no `dangerouslySetInnerHTML`; notification links allow-listed |
| No stack traces | OK — friendly Indonesian errors; `app/error.tsx` |

### 2.6 Payments / business logic
| Item | Status | Evidence |
|---|---|---|
| Server prices | OK | the order-creation function computes totals |
| Invalid qty | OK | 1–99 enforced in DB |
| Verified webhooks | OK | SHA-512 signature (timing-safe) + status re-read from Midtrans |
| Discount reuse | OK | deposit credit once per reservation (unique index, atomic) |
| Idempotency / double tap | Fixed | one open bill per order and per reservation (unique indexes); UI busy guards |
| Order spam | Fixed (prior pass) | max 10 orders / 10 min per account  |
| Cancel-then-pay race | Fixed | customer can't cancel while a bill is open; app closes bills first  |
| Unpaid reservation holds | Fixed | auto-cancel after 15 min (pg_cron) |

### 2.7 Uploads
| Item | Status | Evidence |
|---|---|---|
| Real file type | Fixed (this pass) | magic-byte sniffing `lib/image-type.ts` wired into `uploadPhoto` (`app/an app-variant env var/actions.ts`); bucket MIME allow-list + 2 MB |
| Bucket privacy | OK | menu photos intentionally public-read; writes only into own restaurant folder |
| Promised deletion | OK | no promise of photo deletion; account deletion removes profile data |
| Path traversal | OK | object key = `<restaurant uuid>/<random uuid>.<ext>` |

### 2.8 Network / headers (verified live)
HSTS preload ✔, HTTP→HTTPS 308 ✔, CSP `frame-ancestors 'none'` + `X-Frame-Options: DENY` ✔, nosniff ✔, Referrer-Policy ✔, Permissions-Policy ✔. CORS: Vercel sends `Access-Control-Allow-Origin: *` on pages without credentials (browsers send no cookies) and the API answers no CORS preflight → OK. Open redirect fixed (`safeNext`, unit-tested). No SSRF (server fetches only Midtrans/Supabase fixed hosts). No third-party CDN scripts. No custom domains → no dangling DNS.

### 2.9 Dependencies
Web: `npm audit --omit=dev` → **0** vulnerabilities. Mobile: **3 moderate** (`minimatch` via `@expo/fingerprint`, build-time tooling only; fix requires downgrading Expo → not applied). All packages are official (next, @supabase/*, expo-*, zod, @expo-google-fonts/*). Licenses: MIT/Apache/OFL (fonts).

### 2.10 Abuse / cost
Email is the only per-request cost: Supabase per-address + project rate limits; Brevo free quota. SMS/AI: N/A. Human: billing alerts.

### 2.11 AI — N/A (no AI features; privacy policy states no AI processing).

### 2.12 Logging
Vercel function logs + Supabase logs; errors logged without tokens/passwords (only `console.error` of action names). Human: alerting.

### 2.13 Attack scenarios
| # | Scenario | Result / how verified |
|---|---|---|
| 1 | `/admin` | No admin area; an app-variant env var routes need role + own restaurant (RLS) |
| 2 | Change ID | RLS → 0 rows (PGlite tests "other customer cannot see order") |
| 3 | API key in browser | only public anon key; bundles scanned |
| 4 | Edit price | server recomputes in the order-creation function (test) |
| 5 | Order −1 | rejected 1–99 (test "Jumlah tidak valid") |
| 6 | Fake payment | webhook signature + Midtrans re-read; clients can't write payments |
| 7 | Discount ×100 | deposit credit once (test "deposit used only once") |
| 8 | Admin at signup | metadata role ignored (test "sign-up metadata cannot grant an app-variant env var") |
| 9 | Guess OTP | Supabase OTP 6–8 digits, expiry, verify rate limit |
| 10 | Prompt injection | N/A, no AI |
| 11 | Script in username | username regex `[a-z0-9_.]`; React escapes |
| 12 | Non-image upload | magic bytes + bucket MIME (unit test `image-type.test.ts`) |
| 13 | Secrets in git | history scan clean |
| 14 | SQL in form | parameterized; search sanitized |
| 15 | Header bypass | patched Next + checks in actions/RLS |
| 16 | `.git` download | 404 live |
| 17 | Read bucket | public by design (menu photos only); no listing of private data |
| 18 | Leaked passwords | Human: enable Leaked Password Protection |
| 19 | Wipe DB | anon read-only catalog; deletes need an app-variant env varship |
| 20 | CDN malware | no external scripts |
| 21 | SMS bill | N/A (no SMS) |
| 22 | Forge JWT | signing key only in Supabase; signature verified |
| 23 | Pre-register email | email confirmation required |
| 24 | Subdomain takeover | N/A, no custom domains |
| 25 | SSRF to metadata | no user-controlled fetch |
| 26 | Path traversal | no file-system reads from input |
| 27 | Reset to attacker host | fixed base URL, codes not links |
| 28 | Source maps | 403 live |
| 29 | Invisible frame | `frame-ancestors 'none'`, XFO DENY live |
| 30 | Phishing redirect | `safeNext` rejects `//`, `/\t/`, backslash (unit test) |
| 31 | Which emails exist | login/reset uniform; sign-up reveals by design (an app-variant env var decision) |

## 4. Section 3 — Edge cases
| Case | Status | Note |
|---|---|---|
| Double tap pay/submit | Fixed | busy guards + unique open-bill indexes |
| Email capitals/spaces | Fixed | trim + lowercase (web + mobile) |
| Apostrophes / non-ASCII | OK | React escaping, parameterized SQL |
| iPhone HEIC / EXIF | OK | iOS converts to JPEG; images re-encoded (browser-image-compression / expo-image-manipulator) which drops EXIF incl. location |
| Password reset | Fixed | code → new password with rules + confirm |
| Time zones | OK | all logic pinned to Asia/Jakarta, DB `timestamptz` |
| Signal lost after paying | OK | webhook marks paid; status re-synced on return |
| Account deletion | Fixed | `/legal/hapus-akun`, in-app; orders anonymised  |
| Apple Hide-My-Email | N/A | no Apple sign-in |
| Traffic spike | Human/known limits | Supabase free: 200 realtime connections (polling fallback added), auth email quota; Vercel hobby limits |

## 5. Section 4 — Legal
| Item | Status | Where |
|---|---|---|
| Privacy policy (data, AI, third parties) | Fixed | `/legal/privasi` (UU PDP 27/2022; lists Supabase, Vercel, Midtrans, Brevo, Google; no AI) |
| Sub-processor list | Fixed | in privacy policy |
| Terms with liability cap | Fixed (this pass) | `/legal/syarat` "Batasan tanggung jawab" |
| Refund / Cookie policy | Fixed | `/legal/refund`, `/legal/cookie` |
| DPA | N/A | not B2B-contracted (student project) |
| Business details | Fixed | honest student-project notice + contact (a contact-email env var) |
| Unticked consent checkbox | Fixed | profile completion (web prior pass; **mobile this pass**), timestamp a consent timestamp column  |
| Cookie banner | N/A | only strictly necessary storage (session, cart); documented in cookie policy |
| No trackers before consent | OK | no trackers |
| Data minimization | OK | name, username, optional phone, email |
| Export + deletion | Fixed | export JSON an export endpoint + mobile bridge `exportData` (prior pass); deletion (above) |
| Age gate | Fixed | 18+ / guardian-consent checkbox at sign-up |
| Subscriptions | N/A | none |
| SDK audit / dark patterns / hidden fees | OK | no ad/analytics SDKs; all prices shown before ordering |
| Fake reviews / claims / logos | OK | none |
| Images / fonts licensed, self-hosted fonts | OK | seed photos are project assets (confirm source); fonts OFL, self-hosted by `next/font` and bundled in the app |
| Session replay | N/A | none |
| Unsubscribe in marketing email | N/A | transactional email only |
| DMCA agent | N/A | uploads limited to restaurant an app-variant env vars' own menu photos |

## 6. Section 5 — Accessibility
Alt text: all `<img>/<Image>` have alt (grep). Contrast (computed): ink-3/paper 5.20, ink-2/paper 7.43, cobalt/white 8.53, err 5.84, ok 5.79, warn 6.65, ink-3/sheet 4.76 → all ≥ AA. Global `:focus-visible` ring; 44–48 px targets; mobile `accessibilityRole/Label`. Automated axe/Lighthouse: **not run this pass** (Human: run Lighthouse on `/jelajah`, `/masuk`).

## 7. Section 6 — Design anti-patterns
None found: no gradient text, glassmorphism, backdrop-blur, fading hover buttons, scroll fade-ins, emojis in headings, Inter/Space Grotesk/Instrument Serif (fonts: Familjen Grotesk, Onest, Spline Sans Mono), no em dashes in UI strings, Phosphor icons (not Lucide), custom components (no shadcn).

## 8. Section 7 — Public pages / SEO
| Item | Status |
|---|---|
| Custom 404 | OK `app/not-found.tsx` |
| robots.txt + sitemap | Fixed (prior pass) `app/robots.ts`, `app/sitemap.ts` (an app-variant env var app disallows all) |
| Titles / meta descriptions | Fixed per app (`app/layout.tsx`) |
| Open Graph image | Fixed `app/opengraph-image.png` + `metadataBase` |
| CTA, internal links, privacy in footer | OK (login/legal links) |
| Thank-you page, breadcrumbs, case studies, FAQs, response-time promise, map, reviews, local-business schema, GA | N/A — app, not a marketing site; no analytics by design |

## 9. Tests run (this pass)
- Web: `tsc` clean, `eslint` clean, Vitest **13/13** (incl. `safeNext`, password rules, `sniffImage`), PGlite DB tests **59 OK / 0 FAIL**, `next build` (see commit).
- Mobile: `tsc` clean, `expo export --platform android` bundles.
- Live checks with curl (headers, `.git`, `.env`, source maps, CORS preflight, HTTP→HTTPS).
- `/security-review`: not re-run this pass; covered by the earlier 3-reviewer audit (DB/authz, web surface, edge cases) whose findings are all Fixed above.

## 10. Remaining risks / recommendations
1. Enable CAPTCHA (Turnstile) + Leaked Password Protection in Supabase.
2. Encrypt the mobile session storage (SecureStore-backed adapter).
3. Revoke other sessions on password change (`signOut({ scope: "others" })` after `updateUser`).
4. Restaurant vetting: anyone can become an an app-variant env var and appear in the catalog (fine for a student demo; add admin approval for real use).
5. Reservation double-booking race (two bookings in the same second): an app-variant env var can still confirm only one.
6. Run Lighthouse/axe; real-device testing of both APKs.

## 11. Human-only checklist
- [ ] 2FA on GitHub, Vercel, Supabase, Expo, Google Cloud, Midtrans, Brevo
- [ ] Supabase: CAPTCHA, Leaked Password Protection, OTP length/expiry, rate limits, backups
- [ ] Billing alerts / spend caps (Vercel, Supabase, Expo, Brevo)
- [ ] Set a contact-email env var on both Vercel projects
- [ ] Confirm license/source of seed photos
- [ ] Legal review of the policies before any real (non-sandbox) launch
- [ ] Rotate keys that were ever pasted into chats or screenshots (Supabase secret key, Brevo SMTP key)

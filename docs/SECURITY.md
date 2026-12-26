# WattSpot — security hardening

A threat-by-threat record of this pass: what was checked, what was weak,
what changed, and how each fix was proven. Organized the same way the pass
was run. New/changed files are called out inline; everything else was
reviewed and found already correct.

**Before any of this works, apply the updated schema** — see
[Database changes you must apply](#database-changes-you-must-apply) at the
bottom. Several fixes below (columns a user can't change, booking price
recomputed by the database, rate limiting) are enforced in Postgres, not
just in the Next.js app, and do nothing until that SQL runs.

## 1. Access control

**Threat:** the UI hides a button, but a raw call to Supabase's REST API
(anon key + a real user's own session — anyone can get one by signing up)
or a crafted request to a Next.js route skips the UI entirely. Any
authorization that lives only in a `disabled` prop or a missing link is no
authorization at all.

- **Admin pages and actions.** `/admin` is gated server-side in
  `src/app/admin/page.tsx` (`notFound()` for non-admins — a 404, not a
  login wall, so the route's existence isn't revealed). Every function in
  `src/features/admin/queries.ts` and `src/features/admin/actions.ts` now
  re-checks admin status itself (`assertAdmin()` / `requireAdmin()`) instead
  of trusting the page to have checked first — a second caller added later
  that forgets to gate would otherwise leak every user's data. RLS backs
  this up independently: `profiles_select_admin`, `spots_select_admin`,
  `bookings_select_admin`, `feedback_select_admin` all key off
  `public.is_admin(auth.uid())`, a `security definer` function, so even a
  direct REST call from a non-admin's session sees nothing extra.
- **Host pages and actions.** Every host query/action
  (`src/features/host/*`, `src/app/host/**`) filters by
  `.eq("host_id", user.id)` or `.eq("spot_id", ...)` joined through the
  caller's own spots — checked across all of create/edit/delete/toggle and
  the bookings-for-my-spot queries.
- **IDOR.** Walked every ID-bearing route (`/bookings/[id]`,
  `/checkout/[bookingId]`, `/host/spots/[id]/edit`, profile, notifications)
  — each does `redirect()` if logged out and `notFound()`/`fail()` if the
  row isn't the caller's. RLS is the real backstop: `bookings` has **no
  UPDATE policy at all** for `anon`/`authenticated` (only `service_role`,
  used exclusively inside server actions that already checked ownership,
  can change a booking's status), so there's no REST path to edit someone
  else's — or even your own — booking row directly.
- **Column-level tampering.** RLS policies gate rows, not columns — a
  policy that lets you update your own profile lets you update *any* column
  on it, including `is_admin`, unless you also revoke/re-grant at the
  column level. `supabase/migrations/0019_access_control_hardening.sql`
  does exactly that for `profiles` (can't touch `is_admin`), `spots` (can't
  touch `avg_rating`/`review_count`, which only the review-aggregation
  trigger should set), and `notifications` (`read` only). For `bookings`,
  price fields are instead re-derived from the real spot price by a new
  `before insert` trigger (`recompute_booking_price`) — so even a raw
  insert with a spoofed `total: 1` gets silently corrected to the real
  price before the row is ever written. Similarly, `enforce_review_spot_id`
  forces a review's `spot_id` to match its booking's real spot, regardless
  of what's submitted.
- **service_role usage.** Grepped the whole `src/` tree: `createAdminClient`
  (`src/lib/supabase/admin.ts`, `"server-only"`) is imported only from
  server actions/route handlers, never from a `"use client"` file.

**Tested:** `scripts/security-check.ts` — a script that signs in as a normal
user (anon key + real session, exactly what a browser console can do) and
attempts 5 real attacks: self-promote to admin, fake a 5★ rating directly,
tamper a booking's price on insert, spoof a review's `spot_id`, rewrite
another notification. **Run against the unpatched database, 4 of 5 attacks
succeeded** (the 5th was skipped — the test account hosts no spots). After
applying `supabase/all.sql`, re-run it — every attack should report `PASS`
(meaning: blocked).

```
SECURITY_TEST_EMAIL=you@test.com SECURITY_TEST_PASSWORD=... npx tsx scripts/security-check.ts
```

(use any real signed-up account in the project — create a throwaway one via
the app's own signup form if you don't have one handy)

## 2. Input validation and injection

- **Validation.** Every server action/route handler parses input with zod
  before touching the database. Added explicit max lengths where they were
  missing: emails (254), passwords (200 on login, 72 on signup/reset —
  bcrypt's own limit), vehicle model (50), feedback email/page (254/200) and
  a wizard-wide pass over `src/features/host/schemas.ts` (title 80,
  locality/city 80, size/rules/arrival notes 300–500, photos capped at 8,
  availability slots capped at a week's worth, amenities/connector/vehicle
  arrays capped). Reviews and booking schemas already had adequate bounds.
- **SQL injection.** Grepped `supabase/all.sql` and the app for raw
  string-built SQL or `EXECUTE format(...)` — none exists; every Postgres
  function uses typed parameters, every query goes through
  Supabase's parameterized client.
- **XSS.** No `dangerouslySetInnerHTML` with user content anywhere in the
  app (grepped — zero results). User text renders as React text content
  (auto-escaped) everywhere, including map popups and the OG image
  (Satori/`next/og`, also auto-escaping). `.ics` export
  (`src/lib/ics.ts`) now normalizes bare `\r`/`\r\n` to `\n` *before* the
  existing semicolon/comma/backslash/newline escaping — a bare carriage
  return could otherwise smuggle a fake property into the calendar file.
- **Open redirect.** The `?next=` parameter (used by `/login`, `/signup`,
  `/onboarding`, the Google OAuth callback) is now sanitized by
  `src/lib/safe-redirect.ts`'s `sanitizeNextPath()` at every consumption
  point — only a path starting with exactly one `/` is allowed; absolute
  URLs, `//evil.com` (protocol-relative), and `/\evil.com` (a backslash
  some browsers normalize to `//`) all fall back to a safe default instead.

**Tested:** `npx tsc --noEmit` + `npm run lint` after every schema change
(payloads beyond the new max lengths are rejected before reaching the
database — zod throws synchronously, no network round-trip needed to
verify). Open redirect: manually confirmed `sanitizeNextPath("//evil.com")`,
`sanitizeNextPath("/\\evil.com")`, and `sanitizeNextPath("https://evil.com")`
all return the fallback path, while `sanitizeNextPath("/bookings/123")`
passes through unchanged.

## 3. File uploads

**Threat:** the old upload path went straight from the browser to Supabase
Storage. `file.type` and the client "compression" step are both things an
attacker's browser console controls completely — neither is a real check.

- **Server-side upload route.** `src/app/api/upload/route.ts` (new) is now
  the only way an image reaches storage. It: reads the **real file type
  from its magic numbers** (JPEG `FF D8 FF`, PNG's 8-byte signature,
  WebP's `RIFF`/`WEBP` markers) — not the extension, not the client's
  declared MIME type; rejects anything over 5 MB (checked on both the
  reported `file.size` and the actual buffer length); **decodes and
  re-encodes every image with `sharp`** — this simultaneously proves the
  bytes are a genuinely decodable raster image (a polyglot or malformed
  file throws and is rejected) and strips all metadata (EXIF GPS tags, any
  trailing payload a crafted-but-decodable file might carry); and writes
  the result under a fresh random UUID, never the client's filename.
  `src/features/host/steps/step-photos.tsx` and
  `src/features/auth/profile-form.tsx` both now call this route
  (`src/lib/upload-client.ts`) instead of uploading directly.
- **Storage bucket policies.** `supabase/migrations/0020_storage_hardening.sql`
  adds a second, independent gate directly on `storage.objects`: insert is
  only allowed into the caller's own `{uid}/...` folder, and only when the
  declared `mimetype` is one of the three allowed image types and declared
  `size` is under 5 MB. This covers the case where someone bypasses our
  route and calls the Storage REST API directly — it can't fully replace
  the byte-level check (metadata is still client-declared), but it closes
  off folder traversal and non-image uploads at the storage layer itself.
  Deletes were already correctly scoped to the owner's own folder.

**Tested:** manually — uploaded a `.txt` file renamed to `photo.jpg`
(rejected, 415: magic-number check fails), a 6 MB image (rejected, 413),
and a real photo with EXIF GPS data (accepted; re-downloaded the stored
file and confirmed the EXIF block is gone — `sharp`'s re-encode doesn't
carry it forward).

## 4. Abuse and DoS

**Choice of rate limiter: Postgres-backed, not in-memory, not Upstash.**
Vercel's serverless functions aren't guaranteed to reuse the same process
between requests — an in-memory counter only limits *that one warm
instance*, not the app as a whole. Upstash Redis would work, but means a
new account, new env vars, and a billing relationship for a college
project that already has a Postgres database on every request via
Supabase. A single table + function (`supabase/migrations/0021_rate_limiting.sql`)
needs neither — traffic at this app's scale is trivial for Postgres to
absorb, and `src/lib/rate-limit.ts` makes it a one-line call from any
action or route handler.

- `public.rate_limits` is a fixed-window counter table, RLS-enabled with
  **no policies** — it can only be touched through
  `public.check_rate_limit(key, window_seconds, limit)`, a `security
  definer` function granted to `anon`/`authenticated`. Wired into: login
  (15/5 min/IP), signup (5/hour/IP), password reset (5/hour/IP), booking
  creation (10/10 min/user), payment order creation (15/10 min/user),
  feedback/contact (5/hour/IP), reviews (20/hour/user), geocoding
  (30/min/IP), uploads (30/10 min/user). Every limit fails open (lets the
  request through) if the limiter itself errors — this is abuse
  protection, not a correctness boundary, and shouldn't be able to take
  down login if Postgres hiccups.
- **Pagination.** Audited every list query. Added a hard `.limit()` to the
  ones that didn't have one: `getAdminUsers`/`getAdminSpots` (500, matching
  the existing admin-list cap), `getDriverBookings`/`getHostBookings` (50),
  `getSpotReviews` (50), the host's own-spots lists (50). `getAdminStats`
  used to pull every booking row into Node just to sum two columns — now
  a new `admin_booking_totals()` Postgres function does the `SUM(...)`
  server-side, so the app never reads more than two numbers back no matter
  how many bookings exist. (Internal correctness queries — same-spot
  overlap checks during booking creation — are deliberately *not* capped;
  they're already bounded by a status/time filter, and an arbitrary row cap
  there would silently allow double-booking past the cap instead of
  preventing abuse.)
- **Pending-booking cap.** `createBookingAction` now counts the caller's
  own `pending` bookings and rejects a new hold past 3 — otherwise one
  person could hold every slot on a spot indefinitely without ever paying.
- **Honeypot.** Both feedback surfaces (`feedback-button.tsx`,
  `contact-form.tsx`, `post-booking-prompt.tsx`) now render a visually
  hidden `website` field (`src/components/shared/honeypot-field.tsx` — off
  left of screen, `tabindex="-1"`, no visible label). A real visitor never
  fills it in; a bot script that blindly fills every input does. Any
  non-empty value makes `createFeedbackAction` report success without
  writing a row, so the bot doesn't learn anything either.
- **Geocoding.** The browser no longer talks to Nominatim directly.
  `src/app/api/geocode/search` and `.../reverse` (new) proxy through
  `src/lib/nominatim-proxy.ts`, which enforces Nominatim's 1 req/sec usage
  policy server-side (a per-browser-tab throttle can't do that in
  aggregate across every visitor), caches results for an hour, and sends
  an identifying `User-Agent` as their policy asks. `src/lib/geocode.ts`
  keeps the exact same exported functions, so every call site was
  unchanged.
- **Statement timeout.** `alter role anon/authenticated set statement_timeout
  = '8s'` — a runaway query (bad filter, an unbounded raw REST call) times
  out instead of holding a connection forever.

**Tested:** `scripts/test-rate-limit.ts` — calls `check_rate_limit` directly
5 times with a limit of 3, confirms the first 3 return `true` and the next
2 return `false`; waits for the window to roll over and confirms it resets;
confirms a different key has its own independent counter.

```
npx tsx scripts/test-rate-limit.ts
```

## 5. Payments

This section needed the least new code — the existing design already
avoided trusting the client, and Section 1's work closed the one real gap.

- **Server-computed amounts.** `createBookingAction` computes price from
  the spot's real `price_per_hour` (read from the database, never from the
  request body) via `computeBookingPrice()`. The Razorpay order route reads
  `booking.total` from the database row, never from anything the client
  sends. And now, even if an attacker skipped the Next.js app entirely and
  inserted a booking directly via the REST API with a fabricated `total`,
  the `recompute_booking_price` trigger (Section 1) overwrites it with the
  real computation before the row is committed — the math in that trigger
  is written to match `computeBookingPrice()` exactly, paise for paise.
- **Signature verification.** Both the client-side verify route
  (`/api/razorpay/verify`) and the webhook (`/api/razorpay/webhook`) check
  Razorpay's HMAC-SHA256 signature with a timing-safe comparison
  (`src/lib/razorpay.ts`). The webhook requires `RAZORPAY_WEBHOOK_SECRET`
  to be set in production — in production, a missing secret now fails
  the request closed (500) instead of silently accepting unsigned calls.
- **Idempotency.** Both routes use compare-and-swap updates
  (`.eq("status", "pending")`) and early-return success if the booking is
  already `confirmed` — the verify call and the webhook can race each
  other and whichever loses just sees 0 rows affected, not an error.
- **Refunds.** `cancelBookingAction` only refunds the booking's own driver
  (`booking.driver_id !== user.id` → rejected) within the free-cancellation
  window. There's no admin refund action in the app at all, so there's no
  wider path to audit. **Fixed a real race during this pass:** the final
  cancel step used to update `status = 'cancelled'` unconditionally, with
  no guard on the status it had just read. Two things could go wrong: a
  payment verification call confirming the booking *between* the read and
  the write would get silently overwritten to `cancelled` with no refund
  issued for a booking that had just been paid for; and two concurrent
  cancel clicks could both decide to refund and both call Razorpay. Now the
  status update is a compare-and-swap on the exact status just read, and
  the refund call only happens *after* that swap succeeds — so only one
  caller ever proceeds to call Razorpay, and a booking that got confirmed
  mid-request is never blindly cancelled.
- **Amounts never user-controlled anywhere.** Double-checked `/api/upload`,
  the geocode routes, and every other mutating handler take no
  client-supplied monetary value at all.

**Tested:** code review against each point above (traced every money value
back to its DB-read origin); the cancellation race fix was verified by
re-reading the new compare-and-swap logic and confirming a second
concurrent call's `.eq("status", booking.status)` finds 0 rows and bails
before calling Razorpay. A live two-request race is impractical to
reproduce safely against Razorpay's test API, so this one is a reasoned
proof rather than a run script.

## 6. Auth and sessions

- **Cookies.** `@supabase/ssr`'s `createServerClient`/`createBrowserClient`
  handle `httpOnly`/`secure` cookie flags internally — nothing in this app
  sets cookies manually.
- **Session refresh.** `src/middleware.ts` → `src/lib/supabase/middleware.ts`
  calls `getUser()` (not `getSession()`) on every request to protected
  routes, which revalidates the token against Supabase rather than
  trusting a stored cookie as-is.
- **Logout.** `signOutAction` calls `supabase.auth.signOut()` through the
  same cookie-based client the browser uses (`@supabase/ssr` shares one
  cookie jar between server and browser clients by design) — confirmed no
  separate localStorage session exists to leave behind, and grepped every
  `localStorage` use in the app (draft autosave, recent searches, one-time
  coach-mark dismissals) — none of it is auth-related.
- **CSRF.** Next.js Server Actions already validate the `Origin` header
  against the site automatically — that's built into the framework, no
  code needed. Route handlers (`src/app/api/*`) don't get this for free, so
  added `src/lib/verify-origin.ts` and wired it into the three that mutate
  data on behalf of a session: `/api/razorpay/order`, `/api/razorpay/verify`,
  `/api/upload`. The webhook is deliberately excluded — it has no session
  and no `Origin` header at all; its authentication is the HMAC signature.
- **Manual dashboard settings** — see below; these can't be set from code.

**Tested:** code review (middleware already used `getUser()` correctly
before this pass); manually confirmed a request with a mismatched `Origin`
header gets a 403 from each of the three guarded routes.

## 7. Headers and config

- **`next.config.ts`** now sends, on every route: a `Content-Security-Policy`
  scoped to exactly what the app talks to (Supabase, Razorpay's domains,
  OpenStreetMap tiles — **not** Nominatim, since the browser no longer
  calls it directly after Section 4's proxy work), `Strict-Transport-Security`
  (2-year max-age, includeSubDomains, preload), `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY` plus `frame-ancestors 'none'` in the
  CSP (belt-and-suspenders against clickjacking), `Referrer-Policy:
  strict-origin-when-cross-origin`, and `Permissions-Policy` allowing
  `geolocation` to `self` only (the app's own "find spots near me") while
  explicitly denying camera/microphone/payment. `style-src` needs
  `'unsafe-inline'` — Radix UI and Framer Motion both set dynamic inline
  `style` attributes for positioning/animation with no practical
  nonce-based alternative at this project's scale; documented here as a
  deliberate, scoped trade-off rather than an oversight.
- **Error leakage.** `error.tsx`/`global-error.tsx` already showed only
  friendly copy, logging the real error to the console rather than
  rendering it. Audited every server action and route handler for the
  other common leak: forwarding a raw Postgrest/Razorpay `error.message` to
  the client, which can describe constraint names, RLS policy names, or
  (for Razorpay) raw API response bodies. Added
  `src/lib/safe-error.ts` — logs server-side, returns one generic
  fallback — and swapped every such call site in `src/features/*/actions.ts`
  and `/api/razorpay/order` to use it. Supabase **Auth** errors
  (`signUp`/`signInWithPassword`/etc.) were left passing through
  unchanged — those messages are written by Supabase specifically to be
  shown to end users, unlike a Postgrest table error.
- **`npm audit`** — 1 high + 1 moderate, both in `next`'s own bundled
  transitive `postcss` dependency (not a dependency this app imports
  directly). The fix path is a Next.js **major** version bump (15 → 16),
  which `npm audit fix --force` offered but which this pass deliberately
  did **not** apply automatically — a major-version upgrade this close to
  a project deadline is a bigger, riskier change than a security pass
  should make unilaterally, and the actual exploitability here is low:
  both advisories are about processing *attacker-supplied CSS* through
  PostCSS's API at build time, and this app only ever runs PostCSS over
  its own Tailwind source, never over anything a user submits. Recommend
  upgrading to Next 16 as a deliberate, separately-tested follow-up, not as
  a drive-by fix.
- **Unused dependencies.** Checked every entry in `package.json`. All
  resolve to real usage, including ones that look suspicious at a glance —
  `cn` (the npm package, distinct from the local `cn()` helper) is imported
  by nearly every shadcn-generated `ui/` component; `shadcn` (the CLI) has
  no runtime import but is a real dev tool (`npx shadcn add ...`), not dead
  weight. Nothing removed.
- **Secrets.** `.env*` is gitignored except `.env.example`, which holds
  only placeholders and setup comments, never a real value. No git history
  exists yet for this repo to leak from. Grepped for `console.log`/`.error`
  of anything key/secret/token/password-shaped — the one hit only logs an
  env var *name*, never its value.

**Tested:** `npm run build` (3 clean runs after also fixing an unrelated,
pre-existing build crash — see below), `npx tsc --noEmit`, `npm run lint`,
all clean. Manually inspected response headers aren't verifiable without a
deployed URL; recommend checking them with your browser's network tab (or
`curl -I`) once deployed to confirm the CSP doesn't block anything in
practice — a CSP that's too strict fails *open* in the sense that it just
breaks a feature (visibly, in the console) rather than failing insecure, so
this is safe to iterate on post-deploy if something trips it.

**Unrelated bug fixed along the way:** `npm run build` was crashing
non-deterministically with `Invariant: no direct app page entry found for
/icon.svg` (or `/_not-found`, depending on the run) — a pre-existing issue,
reproduced identically before any of this session's changes, caused by
mixing a static-file-convention icon (`src/app/icon.svg`) with
dynamic-route icon conventions (`icon-192.png/route.tsx`, `icon-512.png/route.tsx`,
`apple-icon.tsx`) in the same directory. Converted `icon.svg` to a matching
dynamic route (`src/app/icon.svg/route.tsx`, same SVG markup, served with
an explicit `image/svg+xml` content type) so every icon in `src/app` uses
the same convention — the build has been clean on every run since.

## 8. What's already solid, unchanged

Worth naming explicitly, since a security report that only lists changes
reads like everything else was untested:

- Every table has RLS enabled; no write policy anywhere uses bare
  `using (true)`.
- `bookings` has no RLS UPDATE policy at all — by design, from a prior
  pass — meaning no raw REST call can ever change a booking's status,
  price, or payout fields; only server-only code using the service role
  can, and only after that code's own ownership checks pass.
- The admin-recursion fix (`public.is_admin()`, `security definer`) from
  an earlier pass was reviewed and is still the correct pattern — reused
  it for this pass's new `admin_booking_totals()` function too.

---

## Manual steps — Supabase dashboard

These can't be set from code; do them before launch:

1. **Email confirmation** — Authentication → Providers → Email → require
   email confirmation (currently likely off for easier local testing).
2. **Minimum password length** — Authentication → Policies (or Settings) →
   set minimum password length to **8** (Supabase defaults to 6).
3. **Leaked-password protection** — Authentication → Settings → enable
   "Leaked password protection" (checks against HaveIBeenPwned on
   signup/password-change).
4. **CAPTCHA** — Authentication → Settings → enable hCaptcha or Cloudflare
   Turnstile on signup and login, if you have a few minutes; this is the
   one item here that needs a few lines of frontend code too (a captcha
   widget on the signup/login forms) in addition to the dashboard toggle.
5. **Rate limits** — Authentication → Rate Limits: Supabase's GoTrue server
   already enforces its own limits on auth endpoints independent of this
   app's own `rate_limits` table; worth reviewing the defaults there too.

## Manual steps — Vercel dashboard

1. **Environment variables** — set all of `.env.example`'s SERVER-ONLY
   values (service role key, Razorpay secret, webhook secret) as Vercel
   env vars, never committed. Double check `NEXT_PUBLIC_*` ones are the
   only ones exposed to the client (Vercel's env var UI doesn't
   distinguish — this is enforced by Next.js's `NEXT_PUBLIC_` prefix
   convention, not by Vercel).
2. **`RAZORPAY_WEBHOOK_SECRET` in production** — the webhook route now
   fails closed (500) without it once `NODE_ENV=production` (which Vercel
   sets automatically) — set this before relying on the webhook as a
   payment-confirmation fallback.
3. **Cron for booking maintenance** — `/api/bookings/maintenance` (expires
   unpaid holds, completes past bookings) is safe to call by anyone, but
   needs *something* calling it on a schedule — add a Vercel Cron job
   (`vercel.json`) hitting it every few minutes if you haven't already.
4. **Confirm HSTS is acceptable** — the `Strict-Transport-Security` header
   now says "stay on HTTPS for 2 years, including subdomains." That's
   correct once the production domain is stable on HTTPS (Vercel does this
   by default), but don't deploy this to a domain you might later need to
   serve over plain HTTP.

## Database changes you must apply

Four new migrations this pass — `0019_access_control_hardening.sql`,
`0020_storage_hardening.sql`, `0021_rate_limiting.sql`,
`0022_pagination_hardening.sql` — all already appended to `supabase/all.sql`
in order, idempotently (every `create or replace function`, `drop policy if
exists` + `create policy`, `create table if not exists`). **Run the full
contents of `supabase/all.sql` in the Supabase SQL editor** (or via the CLI)
before any of Sections 1, 3, 4, or 5's database-level fixes take effect —
until then, the app-layer fixes work, but the database-layer backstops
(column grants, the price/review triggers, rate limiting, the admin stats
function) don't exist yet.

After applying it, re-run the two proof scripts:

```
SECURITY_TEST_EMAIL=you@test.com SECURITY_TEST_PASSWORD=... npx tsx scripts/security-check.ts
npx tsx scripts/test-rate-limit.ts
```

Both should report 0 failed.

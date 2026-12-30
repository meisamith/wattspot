# WattSpot

**Airbnb for EV chargers and parking — find a spot near you in Mysuru or Bengaluru, book it by the hour, and pay online.**

Hosts (homes, offices, shops) list their idle parking spots and EV chargers. Drivers find them on a map, book a time slot, and pay through Razorpay. The platform takes a 15% commission on every booking. Built as a polished, real-feeling product rather than a rough prototype — every screen has loading states, empty states, and friendly error handling.

## Key features

- **Map-first discovery** — drivers browse spots on an interactive map (OpenStreetMap), filtered by vehicle type, connector type, and availability.
- **Hourly booking with live availability** — hosts set their own open hours; the booking flow blocks double-booked slots at the database level, not just in the UI.
- **Online payments** — Razorpay checkout (test mode), with server-verified signatures and a webhook fallback for payment confirmation.
- **Host dashboard** — earnings chart, monthly goal tracking, booking management, and a guided listing wizard (category → location → details → price → availability → photos → review).
- **Reviews and ratings**, driver/host notifications, and a post-booking feedback prompt.
- **Admin dashboard** — platform-wide stats, user/spot/booking/feedback management, gated server-side and by database policy, not just a hidden UI route.
- **Installable PWA** with a lightweight service worker and offline banner.
- **Dark mode**, full keyboard navigation, and WCAG-conscious contrast throughout.

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router) + TypeScript
- [Supabase](https://supabase.com/) — Postgres, Auth, Storage, and Row-Level Security
- [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Nova preset, Radix primitives)
- [react-leaflet](https://react-leaflet.js.org/) + OpenStreetMap for maps, OpenStreetMap Nominatim for geocoding (proxied and rate-limited server-side)
- [Razorpay](https://razorpay.com/) (test mode) for payments
- [react-hook-form](https://react-hook-form.com/) + [Zod](https://zod.dev/) for forms and validation
- Deployed on [Vercel](https://vercel.com/)

## Screenshots

> _Add screenshots here before sharing — a few from Explore (map view), a spot's detail page, the booking/checkout flow, and the host dashboard give the best overview._

| Explore (map) | Spot detail | Checkout | Host dashboard |
| --- | --- | --- | --- |
| _screenshot_ | _screenshot_ | _screenshot_ | _screenshot_ |

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Copy `.env.example` to `.env.local` and fill in your own Supabase and Razorpay (test mode) credentials:

```bash
cp .env.example .env.local
```

Every variable is documented inline in `.env.example` — `NEXT_PUBLIC_*` ones are safe to expose to the browser, the rest are server-only and must never be committed.

### 3. Set up the database

In your Supabase project's **SQL Editor**, run the full contents of [`supabase/all.sql`](supabase/all.sql) once. It's idempotent (every statement uses `if not exists` / `or replace` / `drop ... if exists`), so it's safe to re-run if you ever need to.

### 4. Seed some demo data (optional)

```bash
npm run seed       # adds demo spots so Explore isn't empty
npm run seed:clear # removes them again
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Other useful scripts

```bash
npm run lint             # ESLint
npm run typecheck        # tsc --noEmit
npm run build             # production build
npm run test:e2e         # Playwright smoke suite (see Testing, below)
npm run security-check   # proves the access-control hardening blocks real attacks
npm run test:rate-limit  # proves the rate limiter actually throttles
```

## Testing

A Playwright smoke suite covers the critical paths end to end: signup/login,
search, booking + payment (stopping right before Razorpay's own checkout
UI — never a real transaction), cancelling a booking, publishing a host
listing through the full wizard, and admin access.

```bash
npm run test:e2e        # builds, starts the app, and runs the suite
npm run test:e2e:ui     # same, with Playwright's interactive UI
```

It only runs against a **production build** — `next dev`'s React Refresh
client needs `eval()`, which this app's CSP blocks, so dev-mode pages never
fully hydrate. The suite provisions its own two throwaway accounts (one
regular driver/host, one admin) via the service-role key the first time it
runs; see `.env.example` for the optional `E2E_*` variables if you want it
to reuse specific accounts instead of the built-in defaults. It also needs
at least one seeded, bookable demo spot (`npm run seed`) for the
booking/cancel tests to find.

## Security

WattSpot went through a full security-hardening pass — access control, input validation, file upload handling, rate limiting, payment integrity, auth/session hygiene, and security headers. Every fix assumes an attacker can skip the Next.js app entirely and call Supabase's REST API directly with just the public anon key and their own session, and most of them are backed by two automated proof scripts (`scripts/security-check.ts`, `scripts/test-rate-limit.ts`) that attempt the actual attacks against a live database.

See **[`docs/SECURITY.md`](docs/SECURITY.md)** for the full threat-by-threat writeup, what was tested and how, and the manual Supabase/Vercel dashboard steps still needed before a real launch.

## License

[MIT](LICENSE)

---

Built as a Design Thinking project at JSS Science and Technology University by **Amith Choudhary**, **Anuram Pranav**, and **Sughosh Kulkarni**.

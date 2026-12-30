<div align="center">

<img src="docs/screenshots/banner.svg" alt="WattSpot" width="520" />

**Airbnb for EV chargers and parking — list an idle spot, find one on the map, book it by the hour, pay online.**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth%20%2B%20Storage-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Tested with Playwright](https://img.shields.io/badge/Tested%20with-Playwright-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Razorpay test mode](https://img.shields.io/badge/Payments-Razorpay%20%28test%20mode%29-0C2451)](https://razorpay.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

<p align="center">
  <img src="docs/screenshots/search-to-book.gif" alt="Searching for a spot and booking it, stopping at the Razorpay checkout" width="360" />
</p>

<p align="center"><em>Search a locality → pick a spot → pick a time → pay. Stops right at Razorpay's own checkout screen — no real transaction happens in this clip.</em></p>

## The problem

Mysuru and Bengaluru are full of idle private parking spots and home EV chargers that sit unused all day, while drivers nearby circle the block looking for either. There's no simple way for a homeowner to rent out a spare spot for a few hours, or for a driver to find and book one on the way.

## The solution

WattSpot is a two-sided marketplace. Hosts list a spot or charger with their own hours and price; drivers find one on a map, reserve an exact hour, and pay online; the platform keeps a 15% commission. It's built to feel like a real, launched product rather than a prototype — every screen has a loading state, an empty state with a clear next action, and a human (not raw) error message.

Built solo, end to end — product design, UI, Postgres schema and RLS policies, a security-hardening pass, and the Playwright test suite that proves the flows below actually work.

## Screenshots

<table>
<tr>
<td align="center" width="25%">
<img src="docs/screenshots/home-map.png" width="220" alt="Home map with nearby spots" /><br />
<sub>Map-first home — nearby spots, live availability</sub>
</td>
<td align="center" width="25%">
<img src="docs/screenshots/spot-time-wheels.png" width="220" alt="Spot page with arrive/leave time wheels" /><br />
<sub>Pick an exact arrive/leave time</sub>
</td>
<td align="center" width="25%">
<img src="docs/screenshots/checkout.png" width="220" alt="Checkout page with price breakdown" /><br />
<sub>Checkout — price breakdown, 10-minute hold</sub>
</td>
<td align="center" width="25%">
<img src="docs/screenshots/booking-confirmed.png" width="220" alt="Booking confirmed screen" /><br />
<sub>Booking confirmed, with directions</sub>
</td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%">
<img src="docs/screenshots/host-dashboard.png" width="380" alt="Host dashboard with earnings chart" /><br />
<sub>Host dashboard — earnings, goal, upcoming bookings</sub>
</td>
<td align="center" width="50%">
<img src="docs/screenshots/admin.png" width="380" alt="Admin dashboard with platform stats" /><br />
<sub>Admin — platform-wide stats and booking management</sub>
</td>
</tr>
</table>

All screenshots use seeded demo data and throwaway test accounts — no real emails, names, or keys.

## Features

**Driver**
- Map-first search (OpenStreetMap) with filters for vehicle type, connector type, "available now", and max price
- Hourly booking with live availability — double-booked slots are blocked at the database level, not just in the UI
- Exact arrive/leave time picker, free cancellation up to 2 hours before start
- Pay by UPI, card, or netbanking through Razorpay (test mode)
- Booking history, directions to the spot, and reviews after a completed booking

**Host**
- Guided 7-step listing wizard: category → location → details → price → availability → photos → review
- Dashboard with an earnings chart, a monthly goal, and upcoming bookings at a glance
- Manage listings — edit, pause, or delete — and see bookings per spot
- Keeps 85% of every booking; WattSpot's 15% fee is shown up front, never a surprise

**Admin**
- Platform-wide stats: users, spots, bookings, total revenue, platform fees earned
- User, spot, booking, and feedback management tables
- Gated server-side and by database policy — not just a hidden nav link (see [Security](#security))

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [Next.js 15](https://nextjs.org/) (App Router), TypeScript, strict mode |
| UI | [Tailwind CSS 4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Nova preset, Radix primitives) |
| Backend | [Supabase](https://supabase.com/) — Postgres, Auth, Storage, Row-Level Security |
| Maps | [react-leaflet](https://react-leaflet.js.org/) + OpenStreetMap tiles; Nominatim geocoding, proxied and rate-limited server-side |
| Payments | [Razorpay](https://razorpay.com/) — **test mode only** |
| Forms | [react-hook-form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| Testing | [Playwright](https://playwright.dev/) — 10 end-to-end smoke tests against a production build |
| Deployment target | [Vercel](https://vercel.com/) — **not currently deployed**; runs locally via the quickstart below |

## Architecture

```mermaid
flowchart LR
  Browser["Browser / installable PWA"]

  subgraph Vercel["Next.js (App Router)"]
    MW["Middleware — session refresh,\n/onboarding gate"]
    App["Server Components + Server Actions"]
    API["Route handlers\n/api/razorpay/*, /api/geocode/*"]
  end

  subgraph Supabase
    DB[("Postgres\nRow-Level Security")]
    Auth["Auth"]
    Storage["Storage — spot photos"]
  end

  Razorpay[["Razorpay\n(test mode)"]]
  OSM[["OpenStreetMap tiles\n+ Nominatim geocoding"]]

  Browser --> MW --> App
  App <--> Auth
  App <--> DB
  App <--> Storage
  API <--> Razorpay
  API -. proxied, rate-limited .-> OSM
  Browser -. map tiles .-> OSM
```

Every write goes through a server action or route handler — the browser never talks to Supabase with anything more than the public anon key, and RLS enforces ownership independently of whatever the app layer checks.

## Booking flow

```mermaid
sequenceDiagram
  actor Driver
  participant App as Next.js
  participant DB as Postgres (RLS)
  participant RZP as Razorpay (test mode)

  Driver->>App: Pick a spot + time, tap Reserve
  App->>DB: insert booking (status = pending)
  DB-->>DB: trigger recomputes the real price server-side
  DB-->>App: booking id
  App-->>Driver: /checkout/:id (10-minute hold)

  Driver->>App: Tap Pay
  App->>RZP: create order (amount from the DB row, never the client)
  RZP-->>App: order id
  App-->>Driver: open Razorpay checkout
  Driver->>RZP: completes payment (test mode)
  RZP-->>App: payment id + HMAC signature
  App->>App: verify signature
  App->>DB: update booking → confirmed (only if still pending)
  App-->>Driver: Booking confirmed

  Note over Driver,DB: Cancelling instead: compare-and-swap on the<br/>current status, so a payment confirming mid-request<br/>can never be silently overwritten to cancelled.
```

## Security

This went through a dedicated threat-by-threat hardening pass, assuming an attacker can skip the Next.js app entirely and call Supabase's REST API directly with just the public anon key and their own session:

- **Access control** — `/admin` and every host query re-check the caller server-side, backed by RLS policies that key off a `security definer` `is_admin()` function, not app-layer trust alone.
- **Column-level tampering** — RLS gates rows, not columns. `is_admin`, `avg_rating`, and booking prices are either column-revoked or recomputed by a Postgres trigger from the real spot price — a raw insert with a spoofed `total` gets silently corrected before the row is written.
- **Payments** — amounts are always read from the database, never the request body; both the verify route and the webhook check Razorpay's HMAC-SHA256 signature with a timing-safe comparison and use compare-and-swap updates so a race never double-confirms or double-refunds.
- **Rate limiting** — a Postgres-backed limiter (not in-memory — Vercel doesn't guarantee a warm process) throttles login, signup, booking creation, payment orders, reviews, feedback, and geocoding.
- **IDOR / ownership** — every `[id]` route checks the row belongs to the caller; `bookings` has no `UPDATE` policy for anon/authenticated at all, only `service_role` inside server actions that already checked ownership.

Two scripts prove this rather than just claiming it:

```bash
npm run security-check   # signs in as a normal user, attempts 5 real attacks against a live DB
npm run test:rate-limit  # proves the limiter actually throttles and resets on schedule
```

Full threat-by-threat writeup: **[`docs/SECURITY.md`](docs/SECURITY.md)**.

## Testing

A Playwright smoke suite covers the critical paths end to end, against a real production build and a real (seeded) database:

- Signup and login
- Search and filter on the map
- Reserve a spot and pay — stops at Razorpay's own checkout screen, never a real transaction
- Cancel a booking
- Publish a new listing through the full host wizard
- Admin access — both that an admin can reach `/admin`, and that a non-admin gets the real 404, not just a hidden nav link

```bash
npm run test:e2e        # builds, starts the app, and runs the suite
npm run test:e2e:ui     # same, with Playwright's interactive UI
```

It only runs against a **production build** — `next dev`'s React Refresh client needs `eval()`, which this app's CSP blocks. The suite provisions its own two throwaway accounts (driver/host and admin) via the service-role key on first run; see `.env.example` for the optional `E2E_*` variables to point it at specific accounts instead. It also needs at least one seeded, bookable demo spot (`npm run seed`).

## Quickstart

```bash
# 1. Install
npm install

# 2. Environment variables — fill in your own Supabase + Razorpay (test mode) keys
cp .env.example .env.local

# 3. Database — run the full contents of supabase/all.sql once,
#    in your Supabase project's SQL Editor (idempotent, safe to re-run)

# 4. Demo data (optional, but search/booking need at least one spot)
npm run seed

# 5. Run it
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Every variable in `.env.example` is documented inline — `NEXT_PUBLIC_*` ones are safe in the browser, the rest are server-only and must never be committed.

```bash
npm run lint             # ESLint
npm run typecheck        # tsc --noEmit
npm run build             # production build
npm run test:e2e         # Playwright smoke suite
npm run security-check   # proves the access-control hardening blocks real attacks
npm run test:rate-limit  # proves the rate limiter actually throttles
```

## Project structure

```
src/
├── app/           # Next.js routes — pages, layouts, API route handlers
├── components/
│   ├── ui/        # shadcn/ui primitives
│   ├── shared/    # PageHeader, EmptyState, and other app-wide pieces
│   ├── layout/    # navbar, footer, nav search
│   ├── brand/     # logo
│   └── theme/     # dark-mode provider + toggle
├── features/      # one folder per domain: auth, booking, explore, host,
│                  # spot, admin, reviews, notifications, feedback, landing
├── lib/           # money math, dates, rate limiting, Supabase clients, …
└── types/         # hand-written types mirroring supabase/all.sql

supabase/
├── all.sql        # the one file a fresh project needs to run, once
└── migrations/    # the historical record of how the schema got there

scripts/           # seed, seed:clear, security-check, test:rate-limit
tests/e2e/         # the Playwright smoke suite
docs/              # this README's assets, SECURITY.md, UX_DECISIONS.md
```

## License

[MIT](LICENSE)

---

Built solo by **[Amith Choudhary](https://github.com/meisamith)** as a Design Thinking course project at JSS Science and Technology University.

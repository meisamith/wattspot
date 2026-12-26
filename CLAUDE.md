# WattSpot

"Airbnb for EV chargers and parking" for Mysuru and Bangalore. Hosts (homes,
offices, shops) list idle parking spots and EV chargers; drivers find them on
a map, book by the hour, and pay online; the platform takes a 15% commission.

This is a college Design Thinking project that must feel like a real launched
startup — every screen needs to be polished and very easy to use.

## Product

- Roles: driver, host (one user can be both), admin.
- Core flow: host lists a spot → driver finds it on a map → driver books an
  hourly slot → driver pays → host earns → driver leaves a review.
- Stack: Next.js 15, TypeScript, Tailwind, shadcn/ui, Supabase (auth,
  Postgres, storage, RLS), react-leaflet + OpenStreetMap, Razorpay (test
  mode), Vercel, installable PWA.
- Currency is INR (₹), timezone Asia/Kolkata, 24h time shown in 12h format
  (e.g. 6:30 PM).

## UX standards (non-negotiable)

- Mobile-first: design for a 390px phone first, then scale up. Tap targets at
  least 44px (the default/lg/icon Button sizes already meet this — only use
  the compact `xs`/`sm`/`icon-sm` sizes for secondary, non-primary controls).
- Every page has: a clear single primary action, loading skeletons, a
  friendly empty state with a CTA, and a human error state with a retry. No
  blank screens or raw error messages.
- Forms: inline validation (zod + react-hook-form), clear labels, helpful
  placeholders, disable submit while loading, success toast on save. Never
  lose user input on error.
- Plain, friendly language. No jargon. Explain EV terms (CCS2, Type 2, kW)
  with small tooltips.
- Accessibility: semantic HTML, visible focus rings, alt text, aria-labels,
  color contrast at least 4.5:1, full keyboard navigation.
- Feedback for every action: toasts for success/failure, confirm dialogs
  before destructive actions.
- Consistent components from shadcn/ui only; no one-off styling.
- Dark mode supported.

## Voice and tone

WattSpot talks like a helpful friend who happens to know the area well —
never like a legal notice, a system log, or a hype deck.

- **Plain Indian English, no jargon.** "Plug type" not "connector standard";
  "spot" not "listing asset"; "your spot is booked" not "booking confirmed
  successfully." If an EV term is unavoidable (CCS2, kW), explain it in a
  tooltip, don't just define it in prose.
- **Lead with the outcome, not the mechanism.** "You're all set" beats "Your
  request has been processed." "Couldn't save your photo" beats "An error
  occurred while uploading."
- **Short sentences, contractions always** — "we'll", "you're", "don't",
  "can't". Say a thing once; don't stack "please" or hedge with "kindly."
- **Buttons are verbs that describe what happens next**, never a bare
  "Submit" or "OK": "Save changes," "Reserve," "Send feedback," "Hold to
  cancel booking."
- **Errors say what happened, in plain words, then what to do next.** Never
  show a raw error code, stack trace, or HTTP status to a user. "Couldn't
  save your profile. Check your connection and try again" — not "Error 500."
- **Empty states name what's missing and offer one clear action** — never a
  bare "No data" or "Nothing here."
- **Toasts are short and present-tense**, at most one exclamation mark and
  only for a genuine moment of delight (a payment going through), never for
  routine saves.
- **Never say "successfully."** If the toast is telling you it happened, it
  already happened — saying so twice is noise.
- **Be specific, not generic.** Real ₹ amounts, real Mysuru/Bengaluru
  localities, a real name or time — never placeholder-shaped copy.

## Design system

- Brand: WattSpot. Personality: calm, premium, trustworthy — not a generic
  AI-gradient look. No purple/blue gradients, gradient text, glassmorphism,
  emoji icons, or stock-illustration clutter. Copy is short and specific
  (real Mysuru/Bengaluru localities, ₹ amounts), never "✨"-style filler.
- Colors (CSS variables in `src/app/globals.css`, consumed as Tailwind
  tokens). Light mode is default: soft off-white background `#FAFAFA`,
  near-black ink `#18181B`, pure white cards. Neutral (not blue-tinted) greys
  do most of the work — borders/muted text come from the zinc/neutral scale.
  - `primary` — deep emerald `#047857` (hover `#065F46`), the main brand
    colour: buttons, links, active nav, focus ring.
  - `accent` — darker lime `#4D7C0F`, used **only** for small highlights
    (active-filter chips, a key price emphasis, progress dots) — kept dark
    enough to clear 4.5:1 directly on the page background.
  - `accent-bright` — brighter lime `#A3E635`, for graphic-only marks sitting
    on a dark/emerald container (the logo bolt, small decorative sparks) —
    never used as text on the page background (fails contrast there).
  - Dark mode: near-black background `#09090B`, near-white ink `#FAFAFA`,
    brighter emerald `#10B981` as primary, bright lime `#A3E635` as accent.
  - Text-on-brand-colour contrast is theme-dependent, not a fixed rule: in
    light mode `primary-foreground`/`accent-foreground` are **white** (the
    darker emerald/lime clear 4.5:1 with white); in dark mode they're **ink**
    (the brighter emerald/lime need dark text instead). Always use the
    `-foreground` token rather than hardcoding white or ink.
  - Dedicated `success` / `warning` / `danger` tokens on top of shadcn's
    defaults (`success` tracks `primary`; `warning` stays amber `#F59E0B` so
    it reads distinctly from the lime accent).
- Font: **Geist** (via `next/font/google`), set as the `--font-sans` CSS
  variable consumed by Tailwind's `font-sans`. (The brief originally called
  for Inter; we kept the shadcn Nova preset's Geist font instead — this is
  the one intentional deviation from the original brief text.)
- Type scale: `text-display` (3rem/1.1), `text-h1` (2.25rem/1.15), `text-h2`
  (1.5rem/1.3) — all with slightly negative tracking — plus `text-body`
  (1rem/1.6) and `text-caption` (0.8125rem/1.5) for anything that needs 1.5+
  line-height. Defined in `globals.css`'s `@theme inline` block; `body` sets
  `leading-relaxed` as the default. 8px spacing grid, rounded-lg (12px)
  inputs/buttons, rounded-xl/2xl (16–20px) cards and photos, thin 1px
  borders, soft shadows, restrained motion (150–250ms ease; respect
  `prefers-reduced-motion`).
- Logo: `src/components/brand/logo.tsx` — wordmark "WattSpot" with a
  lightning-bolt icon (lucide `Zap`) in `accent-bright` on a `primary`
  square — the one deliberate accent-on-brand-colour placement.
- Component base: shadcn/ui **Nova** preset (Radix primitives, lucide icons).
  `components.json` pins `style: "radix-nova"` — don't switch presets without
  updating this file.

## Engineering rules

- Server actions or route handlers for all writes; RLS on every table; never
  expose secrets to the client; env vars in `.env.local` with a committed
  `.env.example`.
- Small reusable components in `src/components` (`ui/` = shadcn primitives,
  `shared/` = app-wide reusable pieces like `PageHeader`/`EmptyState`,
  `layout/` = navbar/footer, `brand/` = logo, `theme/` = theme provider and
  toggle), feature folders in `src/features`, shared types in `src/types`.
- Supabase client helpers live in `src/lib/supabase/client.ts` (browser) and
  `src/lib/supabase/server.ts` (server components/actions, cookie-based
  session). Both read `NEXT_PUBLIC_SUPABASE_URL` /
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` — unused until real Supabase keys are added
  to `.env.local`.
- Strict TypeScript, no `any`. Run lint and typecheck before saying a task is
  done.
- After each task, summarize what changed and how to test it.

## Project-specific notes

- This repo lives at `~/Desktop/Projects/wattspot` with its own git repo —
  it is intentionally **not** part of the home-directory-wide git repo at
  `~/`.
- Package manager is npm (`package-lock.json` is committed).
- `npm run lint` uses the flat ESLint config (`eslint.config.mjs`,
  ESLint 9/10-style).

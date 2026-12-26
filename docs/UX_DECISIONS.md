# UX decisions

Short rationale per major screen: the user problem, and the call we made. Not a full design spec — see `CLAUDE.md` for the design system and tokens this all draws from.

## Landing (`/`)
- **Problem:** First-time visitors don't know if this is a real, trustworthy marketplace or a toy project.
- **Decision:** Lead with the search box, not a wall of marketing copy — the primary action (find a spot) is visible without scrolling. Trust strip (secure payments, verified hosts, free cancellation) sits directly under the fold to answer "can I trust this" before "how does it work."

## Explore (`/explore`)
- **Problem:** Drivers need to compare several spots by location, price, and connector type at once, on both phone and desktop.
- **Decision:** Map + list side by side on desktop, a single view with a floating toggle on mobile (not two destinations) so context never gets lost. Filters are chips/popovers (desktop) or bottom sheets (mobile) rather than a settings page, since they're meant to be changed mid-browse. A first-time coach pill teaches "tap a pin" instead of a blocking tutorial.

## Spot detail (`/spots/[id]`)
- **Problem:** A driver needs to trust a specific spot (photos, host, reviews) while still being able to book in the same glance.
- **Decision:** Booking widget is sticky alongside the content on desktop so price/availability stay visible while reading reviews. A `min-w-0` grid-item fix (see QA notes) keeps the date picker's horizontal scroller from blowing out the layout on mobile — this was a real bug caught during this pass, not a hypothetical. "Back to Explore" is a fixed link, not reliant on browser history, since the page is also reachable from a shared link.

## Checkout (`/checkout/[bookingId]`)
- **Problem:** Money is involved — the driver needs certainty about what they're paying for and how long they have.
- **Decision:** One column, no distractions, a visible countdown (tabular numerals so it doesn't jitter), and the full price breakdown repeated from the spot page so nothing feels like a surprise. "Back to listing" instead of a generic back button, since the only reasonable prior page is the spot itself.

## Booking confirmation (`/bookings/[id]`)
- **Problem:** This is the "did it actually work" moment — it has to feel resolved, not just logged.
- **Decision:** A drawn checkmark + scale-in instead of a static icon, host contact details surfaced immediately, calendar/print actions right there since people genuinely use this page as a reference later.

## My bookings / Host bookings (`/bookings`, `/host/bookings`)
- **Problem:** Cancelling a booking is high-stakes and easy to fat-finger; a plain confirm dialog is too cheap an action for something irreversible-ish (refund rules apply).
- **Decision:** Press-and-hold to cancel instead of a one-tap "Are you sure?" dialog — the physical commitment matches the weight of the action, with a keyboard/screen-reader fallback (double-Enter) so it's not a trap for non-pointer users.

## Host dashboard (`/host`) and host wizard (`/host/new`, edit)
- **Problem:** Listing a spot is the highest-effort flow in the app; hosts abandon multi-step forms if they lose work.
- **Decision:** Wizard autosaves a draft to localStorage and offers to resume it — "list your spot" shouldn't mean "retype your spot" after a refresh. Photo reordering is drag-and-drop (first photo = cover) since that's the one place hosts fuss over presentation.

## Profile, auth pages (`/profile`, `/login`, `/signup`, …)
- **Problem:** Utility pages that should be unremarkable — the main risk is losing the user's input on a validation error.
- **Decision:** Inline field-level errors (zod + react-hook-form), save buttons that morph through loading/success rather than just disabling, and nothing here fights for attention.

## Navigation (navbar, mobile sheet)
- **Problem:** Users need to know where they are and reach account actions in one motion on a small screen.
- **Decision:** Current page gets a visible active state (not just hover) in both the desktop nav and the mobile sheet. The hamburger sheet uses full `min-h-11` tap targets. Deep pages (spot, checkout, booking detail, host wizard) all get an explicit "back to X" link rather than relying on the browser's back button, since several are reachable via shared/direct links with no history to go back to.

## System states (404, error, offline)
- **Problem:** Dead ends (bad links, server errors, lost connectivity) are where generic frameworks show their seams.
- **Decision:** On-brand 404/500 pages with two concrete ways out (Explore, Home) instead of a bare message. A sticky offline banner (not a blocking modal) tells the user what's wrong without stopping them from reading what's already on screen.

## Static/legal pages (About, Contact, Terms, Privacy, Refund policy, How it works, Host earnings)
- **Problem:** A "beta marketplace" needs these to exist and be honest about being early, without reading like a template nobody wrote for this product.
- **Decision:** Plain language, explicit beta framing, and the refund policy states the actual rule the app enforces (free cancellation up to 2 hours before start) rather than generic boilerplate. Contact reuses the existing feedback table/action rather than a parallel system.

## PWA / installability
- **Problem:** Drivers checking for parking on the move benefit from an installed, app-like experience, not just a bookmark.
- **Decision:** A real manifest with brand icons (the same bolt mark as the in-app logo, not a generic placeholder) and a minimal service worker — enough to pass Android's install criteria without promising full offline support we haven't built.

## What we didn't change
- The Map/List mobile toggle stayed a floating button rather than becoming a full segmented control — the existing pattern already works and wasn't broken.
- Explore's simulated Lighthouse performance score is held down by the map's inherently client-side initialization chain (dynamic Leaflet import → bounds → fetch); real/observed LCP is ~0.7s. Fixing the simulated number further would mean restructuring how the map and data fetch depend on each other, which crosses into the app's core architecture rather than polish.

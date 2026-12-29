-- WattSpot: half-hour booking support
--
-- The app now books in 30-minute steps (minimum 30 minutes) instead of
-- whole hours. `bookings.hours` was already `numeric` with no integer
-- constraint, so no column-type change is needed — but there was also no
-- constraint stopping a raw API call from inserting an odd value like
-- 1.37 hours. This adds one: hours must be a positive multiple of 0.5,
-- enforced server-side regardless of what the client sends — the same
-- defense-in-depth principle as the `recompute_booking_price` trigger
-- (0019), which still recomputes subtotal/platform_fee/total/host_payout
-- from the spot's real price_per_hour and this now-validated `hours` value
-- on every insert, so price validation is untouched by this change.

alter table public.bookings drop constraint if exists bookings_hours_half_hour_steps;
alter table public.bookings add constraint bookings_hours_half_hour_steps
  check (hours > 0 and hours = round(hours * 2) / 2.0);

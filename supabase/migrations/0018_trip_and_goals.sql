-- WattSpot: booking-as-a-journey + host earnings goal
-- Additive only — supports the "I've arrived" trip state, a host's optional
-- "how to find the spot" note, and a monthly earnings goal with a progress bar.

alter table public.bookings
  add column if not exists arrived_at timestamptz;

alter table public.spots
  add column if not exists arrival_notes text;

alter table public.profiles
  add column if not exists monthly_earnings_goal numeric check (monthly_earnings_goal is null or monthly_earnings_goal > 0);

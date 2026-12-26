-- WattSpot: security hardening — access control
-- RLS policies in this app gate rows ("can this user touch this row at
-- all"), but Postgres RLS has no concept of "but not THIS column" — a
-- policy like `profiles_update_own` (using auth.uid() = id) happily lets an
-- authenticated user change *any* column on their own row, including ones
-- the app never exposes a form for. Since the anon key + a user's own JWT
-- can call the Supabase REST API directly (bypassing the Next.js app
-- entirely), every "app never shows a way to do this" assumption must also
-- be enforced at the database layer. This migration:
--   1. Revokes column-level UPDATE on sensitive columns from `authenticated`
--      (is_admin, spots.avg_rating/review_count/host_id/is_demo,
--      notifications' non-`read` columns) and re-grants only the safe subset.
--   2. Adds triggers so booking prices and a review's spot_id are always
--      recomputed/verified server-side, never trusted from client input.

-- ---------------------------------------------------------------------
-- 1. profiles — a user may update their own profile, but never is_admin.
-- ---------------------------------------------------------------------
revoke update on public.profiles from authenticated;
grant update (
  full_name,
  phone,
  avatar_url,
  is_host,
  is_driver,
  onboarded,
  post_booking_feedback_seen,
  default_vehicle_type,
  default_connector_type,
  default_vehicle_model,
  monthly_earnings_goal
) on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- 2. spots — a host may edit their own listing, but never the
--    platform-computed rating fields, the ownership column, or the
--    internal demo-data flag.
-- ---------------------------------------------------------------------
revoke update on public.spots from authenticated;
grant update (
  title,
  description,
  spot_type,
  address,
  locality,
  city,
  lat,
  lng,
  connector_types,
  power_kw,
  vehicle_types,
  price_per_hour,
  photos,
  amenities,
  rules,
  covered,
  slots,
  size_notes,
  arrival_notes,
  is_active
) on public.spots to authenticated;

-- ---------------------------------------------------------------------
-- 3. notifications — a user may only mark their own notifications read,
--    never rewrite their title/body/link.
-- ---------------------------------------------------------------------
revoke update on public.notifications from authenticated;
grant update (read) on public.notifications to authenticated;

-- ---------------------------------------------------------------------
-- 4. reviews — spot_id must always match the reviewed booking's real spot,
--    never a client-chosen value (otherwise a driver could use any of their
--    own completed bookings to post a fake review on an unrelated spot).
-- ---------------------------------------------------------------------
create or replace function public.enforce_review_spot_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select spot_id into new.spot_id from public.bookings where id = new.booking_id;
  if new.spot_id is null then
    raise exception 'Booking not found for review';
  end if;
  return new;
end;
$$;

drop trigger if exists before_review_insert_spot_id on public.reviews;
create trigger before_review_insert_spot_id
  before insert on public.reviews
  for each row execute function public.enforce_review_spot_id();

-- ---------------------------------------------------------------------
-- 5. bookings — subtotal/platform_fee/total/host_payout are always
--    recomputed from the spot's current price_per_hour and the requested
--    hours, server-side, on every insert. A raw API call that tries to
--    insert a booking with a tampered (lower) total is silently corrected
--    to the real price rather than trusted. Mirrors src/lib/money.ts's
--    paise-rounding exactly so a legitimate booking's stored price is
--    byte-for-byte what the app already showed the driver at checkout.
-- ---------------------------------------------------------------------
create or replace function public.recompute_booking_price()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price_per_hour numeric;
  v_subtotal_paise numeric;
  v_platform_fee_paise numeric;
begin
  select price_per_hour into v_price_per_hour from public.spots where id = new.spot_id;
  if v_price_per_hour is null then
    raise exception 'Spot not found for booking';
  end if;

  v_subtotal_paise := round(v_price_per_hour * 100 * new.hours);
  v_platform_fee_paise := round(v_subtotal_paise * 0.15);

  new.subtotal := v_subtotal_paise / 100.0;
  new.platform_fee := v_platform_fee_paise / 100.0;
  new.total := new.subtotal;
  new.host_payout := (v_subtotal_paise - v_platform_fee_paise) / 100.0;

  return new;
end;
$$;

drop trigger if exists before_booking_insert_price on public.bookings;
create trigger before_booking_insert_price
  before insert on public.bookings
  for each row execute function public.recompute_booking_price();

-- WattSpot — combined migration file.
-- Generated from supabase/migrations/*.sql — paste this once into the Supabase SQL editor.
-- Safe to re-run: every statement uses IF NOT EXISTS / OR REPLACE / DROP ... IF EXISTS.

-- ======================================================================
-- 0001_extensions.sql
-- ======================================================================
-- WattSpot: extensions
-- btree_gist lets the bookings exclusion constraint mix an equality check
-- (spot_id) with a range overlap check (tstzrange) in one GiST index.
create extension if not exists btree_gist;

-- ======================================================================
-- 0002_profiles.sql
-- ======================================================================
-- WattSpot: profiles
-- One row per auth.users row. "onboarded" is not in the original brief but
-- is required to know whether /onboarding has already been shown once —
-- is_host/is_driver alone can't tell a never-onboarded user apart from a
-- driver-only user, since both have is_host=false, is_driver=true.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  is_host boolean not null default false,
  is_driver boolean not null default true,
  is_admin boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Public, non-sensitive subset (no phone, no is_admin) for anyone to read —
-- e.g. showing a host's name/avatar on a spot card. Owned by the migration
-- role (which bypasses RLS on profiles), so it exposes exactly these
-- columns regardless of the owner-only policies above.
drop view if exists public.public_profiles;
create view public.public_profiles as
  select id, full_name, avatar_url, is_host, created_at
  from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- ======================================================================
-- 0003_spots.sql
-- ======================================================================
-- WattSpot: spots
create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  spot_type text not null check (spot_type in ('parking', 'charger', 'both')),
  address text not null,
  city text not null,
  lat double precision not null,
  lng double precision not null,
  connector_types text[] not null default '{}'
    check (connector_types <@ array['CCS2', 'Type 2', 'Bharat AC-001', '15A socket', 'CHAdeMO']),
  power_kw numeric check (power_kw is null or power_kw > 0),
  vehicle_types text[] not null default '{}'
    check (vehicle_types <@ array['2W', '4W']),
  price_per_hour numeric not null check (price_per_hour > 0),
  photos text[] not null default '{}',
  amenities text[] not null default '{}',
  rules text,
  is_active boolean not null default true,
  avg_rating numeric not null default 0,
  review_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_spots_city on public.spots (city);
create index if not exists idx_spots_lat_lng on public.spots (lat, lng);
create index if not exists idx_spots_host_id on public.spots (host_id);

alter table public.spots enable row level security;

drop policy if exists "spots_select_active_or_own" on public.spots;
create policy "spots_select_active_or_own"
  on public.spots for select
  using (is_active or host_id = auth.uid());

drop policy if exists "spots_insert_own" on public.spots;
create policy "spots_insert_own"
  on public.spots for insert
  with check (host_id = auth.uid());

drop policy if exists "spots_update_own" on public.spots;
create policy "spots_update_own"
  on public.spots for update
  using (host_id = auth.uid())
  with check (host_id = auth.uid());

drop policy if exists "spots_delete_own" on public.spots;
create policy "spots_delete_own"
  on public.spots for delete
  using (host_id = auth.uid());

-- ======================================================================
-- 0004_availability.sql
-- ======================================================================
-- WattSpot: availability
create table if not exists public.availability (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.spots (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time)
);

create index if not exists idx_availability_spot_id on public.availability (spot_id);

alter table public.availability enable row level security;

drop policy if exists "availability_select_with_spot" on public.availability;
create policy "availability_select_with_spot"
  on public.availability for select
  using (
    exists (
      select 1 from public.spots s
      where s.id = availability.spot_id
        and (s.is_active or s.host_id = auth.uid())
    )
  );

drop policy if exists "availability_insert_own_spot" on public.availability;
create policy "availability_insert_own_spot"
  on public.availability for insert
  with check (
    exists (
      select 1 from public.spots s
      where s.id = availability.spot_id and s.host_id = auth.uid()
    )
  );

drop policy if exists "availability_update_own_spot" on public.availability;
create policy "availability_update_own_spot"
  on public.availability for update
  using (
    exists (
      select 1 from public.spots s
      where s.id = availability.spot_id and s.host_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.spots s
      where s.id = availability.spot_id and s.host_id = auth.uid()
    )
  );

drop policy if exists "availability_delete_own_spot" on public.availability;
create policy "availability_delete_own_spot"
  on public.availability for delete
  using (
    exists (
      select 1 from public.spots s
      where s.id = availability.spot_id and s.host_id = auth.uid()
    )
  );

-- ======================================================================
-- 0005_bookings.sql
-- ======================================================================
-- WattSpot: bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.spots (id) on delete cascade,
  driver_id uuid not null references public.profiles (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null check (end_at > start_at),
  hours numeric not null check (hours > 0),
  subtotal numeric not null check (subtotal >= 0),
  platform_fee numeric not null check (platform_fee >= 0),
  total numeric not null check (total >= 0),
  host_payout numeric not null check (host_payout >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  razorpay_order_id text,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  -- A spot can't have two pending/confirmed bookings with overlapping time
  -- ranges. Needs btree_gist (see 0001) for the spot_id equality term.
  exclude using gist (
    spot_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);

create index if not exists idx_bookings_spot_start on public.bookings (spot_id, start_at);
create index if not exists idx_bookings_driver_id on public.bookings (driver_id);

alter table public.bookings enable row level security;

drop policy if exists "bookings_select_driver_or_host" on public.bookings;
create policy "bookings_select_driver_or_host"
  on public.bookings for select
  using (
    driver_id = auth.uid()
    or exists (
      select 1 from public.spots s
      where s.id = bookings.spot_id and s.host_id = auth.uid()
    )
  );

drop policy if exists "bookings_insert_driver" on public.bookings;
create policy "bookings_insert_driver"
  on public.bookings for insert
  with check (driver_id = auth.uid());

-- ======================================================================
-- 0006_reviews.sql
-- ======================================================================
-- WattSpot: reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  spot_id uuid not null references public.spots (id) on delete cascade,
  driver_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_spot_id on public.reviews (spot_id);

alter table public.reviews enable row level security;

drop policy if exists "reviews_select_all" on public.reviews;
create policy "reviews_select_all"
  on public.reviews for select
  using (true);

drop policy if exists "reviews_insert_completed_booking" on public.reviews;
create policy "reviews_insert_completed_booking"
  on public.reviews for insert
  with check (
    driver_id = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and b.driver_id = auth.uid()
        and b.status = 'completed'
    )
  );

-- ======================================================================
-- 0007_feedback.sql
-- ======================================================================
-- WattSpot: feedback
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  message text not null,
  page text,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

drop policy if exists "feedback_insert_anyone" on public.feedback;
create policy "feedback_insert_anyone"
  on public.feedback for insert
  with check (user_id is null or user_id = auth.uid());

drop policy if exists "feedback_select_admin" on public.feedback;
create policy "feedback_select_admin"
  on public.feedback for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  );

-- ======================================================================
-- 0008_functions_triggers.sql
-- ======================================================================
-- WattSpot: functions + triggers

-- Auto-create a profile row whenever a new auth user signs up (email or OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep spots.avg_rating / review_count in sync when a review is inserted.
create or replace function public.handle_new_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.spots
  set
    avg_rating = round(
      ((avg_rating * review_count) + new.rating) / (review_count + 1), 2
    ),
    review_count = review_count + 1
  where id = new.spot_id;
  return new;
end;
$$;

drop trigger if exists on_review_created on public.reviews;
create trigger on_review_created
  after insert on public.reviews
  for each row execute function public.handle_new_review();

-- ======================================================================
-- 0009_storage.sql
-- ======================================================================
-- WattSpot: storage buckets
-- Both buckets are public-read; uploads are restricted to a folder named
-- after the uploader's own auth uid, e.g. spot-photos/<uid>/<file>.

insert into storage.buckets (id, name, public)
values ('spot-photos', 'spot-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "spot-photos_public_read" on storage.objects;
create policy "spot-photos_public_read"
  on storage.objects for select
  using (bucket_id = 'spot-photos');

drop policy if exists "spot-photos_own_folder_insert" on storage.objects;
create policy "spot-photos_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "spot-photos_own_folder_update" on storage.objects;
create policy "spot-photos_own_folder_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "spot-photos_own_folder_delete" on storage.objects;
create policy "spot-photos_own_folder_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_own_folder_insert" on storage.objects;
create policy "avatars_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_own_folder_update" on storage.objects;
create policy "avatars_own_folder_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_own_folder_delete" on storage.objects;
create policy "avatars_own_folder_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ======================================================================
-- 0010_spots_wizard_fields.sql
-- ======================================================================
-- WattSpot: fields needed by the host listing wizard that weren't in the
-- original spots schema — a neighbourhood/area name separate from the city,
-- and parking-specific details (covered/open, slot count, size notes).
alter table public.spots
  add column if not exists locality text,
  add column if not exists covered boolean,
  add column if not exists slots integer check (slots is null or slots > 0),
  add column if not exists size_notes text;

-- ======================================================================
-- 0011_spots_is_demo.sql
-- ======================================================================
-- WattSpot: flag for seeded demo listings, so they can be told apart from
-- real host listings and bulk-removed later (see scripts/seed.ts).
alter table public.spots
  add column if not exists is_demo boolean not null default false;

create index if not exists idx_spots_is_demo on public.spots (is_demo);

-- Confirms public (including anonymous) read access to active spots, and to
-- the basic public host profile fields spot pages need — both already
-- granted by earlier migrations (0002_profiles.sql's public_profiles view,
-- 0003_spots.sql's spots_select_active_or_own policy); nothing to add here.

-- ======================================================================
-- 0012_bookings_payments_notifications.sql
-- ======================================================================
-- WattSpot: booking details needed for the payments flow, notifications,
-- and the scheduled/on-read maintenance that expires unpaid holds and
-- completes past bookings.

alter table public.bookings
  add column if not exists vehicle_type text
    check (vehicle_type is null or vehicle_type in ('2W', '4W')),
  add column if not exists connector_type text
    check (
      connector_type is null
      or connector_type in ('CCS2', 'Type 2', 'Bharat AC-001', '15A socket', 'CHAdeMO')
    ),
  add column if not exists razorpay_refund_id text;

-- Tighten the insert policy: a driver can only ever create their own
-- booking as 'pending' with no payment fields pre-filled. Every later state
-- change (confirmed after a verified payment, cancelled, refunded) happens
-- through server-only code using the service-role client — bookings has no
-- RLS UPDATE policy at all, by design.
drop policy if exists "bookings_insert_driver" on public.bookings;
create policy "bookings_insert_driver"
  on public.bookings for insert
  with check (
    driver_id = auth.uid()
    and status = 'pending'
    and razorpay_order_id is null
    and razorpay_payment_id is null
  );

-- Unpaid holds expire 10 minutes after creation, freeing the slot (the
-- exclusion constraint only blocks 'pending'/'confirmed' rows).
create or replace function public.expire_pending_bookings()
returns void
language sql
security definer
set search_path = public
as $$
  update public.bookings
  set status = 'cancelled'
  where status = 'pending'
    and created_at < now() - interval '10 minutes';
$$;

grant execute on function public.expire_pending_bookings() to anon, authenticated;

-- A confirmed booking becomes 'completed' once its end time has passed.
create or replace function public.complete_past_bookings()
returns void
language sql
security definer
set search_path = public
as $$
  update public.bookings
  set status = 'completed'
  where status = 'confirmed'
    and end_at < now();
$$;

grant execute on function public.complete_past_bookings() to anon, authenticated;

-- public.notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- No insert policy: notifications are only ever created by the trigger
-- below (security definer, bypasses RLS), never inserted directly by a
-- client.
create or replace function public.handle_booking_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_host_id uuid;
  v_spot_title text;
begin
  if new.status = old.status then
    return new;
  end if;

  select host_id, title into v_host_id, v_spot_title
  from public.spots where id = new.spot_id;

  if new.status = 'confirmed' then
    insert into public.notifications (user_id, title, body, link) values
      (new.driver_id, 'Booking confirmed',
        'Your booking for ' || coalesce(v_spot_title, 'a spot') || ' is confirmed.',
        '/bookings/' || new.id),
      (v_host_id, 'New booking confirmed',
        'A driver booked ' || coalesce(v_spot_title, 'your spot') || '.',
        '/host/bookings');
  elsif new.status = 'cancelled' and old.status = 'confirmed' then
    -- Only notify when a *confirmed* booking is cancelled — silently
    -- expired, never-paid holds shouldn't generate a "cancelled" alert.
    insert into public.notifications (user_id, title, body, link) values
      (new.driver_id, 'Booking cancelled',
        'Your booking for ' || coalesce(v_spot_title, 'a spot') || ' was cancelled.',
        '/bookings'),
      (v_host_id, 'Booking cancelled',
        'A booking for ' || coalesce(v_spot_title, 'your spot') || ' was cancelled.',
        '/host/bookings');
  end if;

  return new;
end;
$$;

drop trigger if exists on_booking_status_change on public.bookings;
create trigger on_booking_status_change
  after update of status on public.bookings
  for each row execute function public.handle_booking_status_change();

-- ======================================================================
-- 0013_booking_counterparty_contact.sql
-- ======================================================================
-- WattSpot: once a booking is confirmed, the driver and host need to see
-- each other's contact phone (shown on the booking confirmation page / host
-- bookings list) — profiles.phone is otherwise owner-only. This adds a
-- second, narrowly-scoped SELECT policy (Postgres RLS policies on the same
-- table are OR'd together, so the existing owner-only policy is untouched).
drop policy if exists "profiles_select_booking_counterparty" on public.profiles;
create policy "profiles_select_booking_counterparty"
  on public.profiles for select
  using (
    exists (
      select 1 from public.bookings b
      join public.spots s on s.id = b.spot_id
      where b.status = 'confirmed'
        and (
          (b.driver_id = auth.uid() and s.host_id = profiles.id)
          or (s.host_id = auth.uid() and b.driver_id = profiles.id)
        )
    )
  );

-- ======================================================================
-- 0014_dashboards_admin_feedback.sql
-- ======================================================================
-- WattSpot: dashboards, admin, feedback
-- Extends feedback with rating/category/email, adds a one-shot flag for the
-- post-booking feedback prompt, and grants admins read access (plus spot
-- hide/unhide) across tables that are otherwise scoped to their owner.

alter table public.feedback
  add column if not exists rating smallint check (rating between 1 and 5),
  add column if not exists category text check (category in ('bug', 'idea', 'love_it', 'other')),
  add column if not exists email text;

alter table public.profiles
  add column if not exists post_booking_feedback_seen boolean not null default false;

-- Admins can read every profile (for the admin users table). Additive to
-- "profiles_select_own" — RLS OR's permissive SELECT policies together.
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  );

-- Admins can read every spot regardless of is_active (additive to
-- "spots_select_active_or_own"), and hide/unhide any spot.
drop policy if exists "spots_select_admin" on public.spots;
create policy "spots_select_admin"
  on public.spots for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  );

drop policy if exists "spots_update_admin" on public.spots;
create policy "spots_update_admin"
  on public.spots for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  );

-- Admins can read every booking (for the admin bookings table + revenue
-- stats), additive to "bookings_select_driver_or_host".
drop policy if exists "bookings_select_admin" on public.bookings;
create policy "bookings_select_admin"
  on public.bookings for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin
    )
  );

-- ======================================================================
-- 0015_saved_preferences.sql
-- ======================================================================
-- WattSpot: saved search/booking preferences
-- Remembers a driver's last-used vehicle and connector type so Explore and
-- the booking widget can default to them instead of starting blank.

alter table public.profiles
  add column if not exists default_vehicle_type text
    check (default_vehicle_type is null or default_vehicle_type in ('2W', '4W')),
  add column if not exists default_connector_type text
    check (
      default_connector_type is null
      or default_connector_type in ('CCS2', 'Type 2', 'Bharat AC-001', '15A socket', 'CHAdeMO')
    );

-- ======================================================================
-- 0016_fix_admin_rls_recursion.sql
-- ======================================================================
-- WattSpot: fix infinite RLS recursion from the admin policies
-- "profiles_select_admin" (added in 0014) checks `exists (select ... from
-- profiles where is_admin)` directly inside a policy ON profiles — so
-- evaluating that one policy re-triggers RLS on profiles, which evaluates
-- the same policy again, forever. Any query touching profiles (directly or
-- via an admin policy's subquery on another table) recurses until Postgres
-- aborts with "infinite recursion detected in policy for relation ...".
--
-- Fix: do the admin check inside a SECURITY DEFINER function. Functions
-- like this run with the privileges of their owner, so the query inside
-- bypasses RLS entirely instead of re-entering it.

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select is_admin from public.profiles where id = uid), false);
$$;

grant execute on function public.is_admin(uuid) to anon, authenticated;

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select
  using (public.is_admin(auth.uid()));

drop policy if exists "spots_select_admin" on public.spots;
create policy "spots_select_admin"
  on public.spots for select
  using (public.is_admin(auth.uid()));

drop policy if exists "spots_update_admin" on public.spots;
create policy "spots_update_admin"
  on public.spots for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "bookings_select_admin" on public.bookings;
create policy "bookings_select_admin"
  on public.bookings for select
  using (public.is_admin(auth.uid()));

-- Also predates this fix (0007) and had the same latent risk once any
-- self-referential profiles policy existed — point it at the safe helper too.
drop policy if exists "feedback_select_admin" on public.feedback;
create policy "feedback_select_admin"
  on public.feedback for select
  using (public.is_admin(auth.uid()));


-- 0017_vehicle_profile.sql
-- Specific vehicle model (not just type/connector) — lets us say "Fits your
-- Nexon EV" instead of asking about connectors. default_vehicle_type/
-- default_connector_type stay in sync (derived from the chosen model).

alter table public.profiles
  add column if not exists default_vehicle_model text;

-- 0018_trip_and_goals.sql
-- Booking-as-a-journey + host earnings goal — additive only.

alter table public.bookings
  add column if not exists arrived_at timestamptz;

alter table public.spots
  add column if not exists arrival_notes text;

alter table public.profiles
  add column if not exists monthly_earnings_goal numeric check (monthly_earnings_goal is null or monthly_earnings_goal > 0);

-- ======================================================================
-- 0019_access_control_hardening.sql
-- ======================================================================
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

-- ======================================================================
-- 0020_storage_hardening.sql
-- ======================================================================
-- WattSpot: security hardening — storage uploads
-- The app's own upload route (src/app/api/upload/route.ts) is the only
-- *intended* way images get into these buckets — it checks real file bytes
-- (magic numbers), re-encodes with sharp, and writes a random filename. But
-- storage's own RLS policies are a separate boundary: anyone with the
-- public anon key and their own session JWT can call the Storage REST API
-- directly, skipping the app and its route entirely. These policies make
-- that direct path reject anything that isn't a reasonably-sized declared
-- image, as a second, independent gate — not a replacement for the
-- byte-level check, which only a server that can decode the image can do.

drop policy if exists "spot-photos_own_folder_insert" on storage.objects;
create policy "spot-photos_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and coalesce(metadata ->> 'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

drop policy if exists "avatars_own_folder_insert" on storage.objects;
create policy "avatars_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and coalesce(metadata ->> 'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

-- ======================================================================
-- 0021_rate_limiting.sql
-- ======================================================================
-- WattSpot: security hardening — rate limiting and statement timeout
--
-- A single Postgres-backed fixed-window counter, reused by every
-- rate-limited action (login, signup, password reset, bookings, payment
-- orders, feedback, reviews, geocoding, uploads). Chosen over an in-memory
-- limiter because Vercel's serverless functions are not guaranteed to reuse
-- the same process between requests (no shared memory across instances or
-- regions), and chosen over adding Upstash Redis because the app already
-- has a Postgres database on every request via Supabase — one more table
-- and function needs no new account, env vars, or billing relationship,
-- and the traffic this app sees (a college project, not production scale)
-- is trivial for Postgres to absorb per request.
--
-- The table itself is never exposed to anon/authenticated directly (RLS
-- enabled, no policies) — the only way to touch it is the SECURITY DEFINER
-- function below, so no one can read other callers' counters or reset their
-- own by writing to the table directly.

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 1,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_key text,
  p_window_seconds int,
  p_limit int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz;
  v_count int;
begin
  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  -- Opportunistic cleanup so the table doesn't grow forever — cheap enough
  -- to run unconditionally given this app's traffic.
  delete from public.rate_limits where window_start < clock_timestamp() - interval '1 day';

  insert into public.rate_limits as rl (key, window_start, count)
  values (p_key, v_window_start, 1)
  on conflict (key, window_start)
  do update set count = rl.count + 1
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

grant execute on function public.check_rate_limit(text, int, int) to anon, authenticated;

-- A runaway query (bad filter, accidental cross join, a raw REST call with
-- no limit) should time out instead of tying up a connection indefinitely.
alter role anon set statement_timeout = '8s';
alter role authenticated set statement_timeout = '8s';

-- ======================================================================
-- 0022_pagination_hardening.sql
-- ======================================================================
-- WattSpot: security hardening — pagination / unbounded-query limits
--
-- getAdminStats previously pulled every row of `bookings` into the app just
-- to sum two columns in JS — an unbounded SELECT that grows without limit
-- as the platform ages. Doing the sum in Postgres means the app never reads
-- more than two numbers back, no matter how many bookings exist.

create or replace function public.admin_booking_totals()
returns table (total_revenue numeric, platform_fees_earned numeric)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Not authorized';
  end if;

  return query
    select
      coalesce(sum(total), 0),
      coalesce(sum(platform_fee), 0)
    from public.bookings
    where status in ('confirmed', 'completed');
end;
$$;

grant execute on function public.admin_booking_totals() to authenticated;

-- ======================================================================
-- 0023_half_hour_bookings.sql
-- ======================================================================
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

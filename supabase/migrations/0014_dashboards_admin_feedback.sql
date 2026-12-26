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

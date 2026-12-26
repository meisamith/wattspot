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

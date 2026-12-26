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

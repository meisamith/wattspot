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

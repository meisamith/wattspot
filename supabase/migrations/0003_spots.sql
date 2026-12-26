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

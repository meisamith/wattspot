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

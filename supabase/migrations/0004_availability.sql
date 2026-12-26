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

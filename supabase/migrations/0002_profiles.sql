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

-- WattSpot: flag for seeded demo listings, so they can be told apart from
-- real host listings and bulk-removed later (see scripts/seed.ts).
alter table public.spots
  add column if not exists is_demo boolean not null default false;

create index if not exists idx_spots_is_demo on public.spots (is_demo);

-- Confirms public (including anonymous) read access to active spots, and to
-- the basic public host profile fields spot pages need — both already
-- granted by earlier migrations (0002_profiles.sql's public_profiles view,
-- 0003_spots.sql's spots_select_active_or_own policy); nothing to add here.

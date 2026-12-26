-- WattSpot: fields needed by the host listing wizard that weren't in the
-- original spots schema — a neighbourhood/area name separate from the city,
-- and parking-specific details (covered/open, slot count, size notes).
alter table public.spots
  add column if not exists locality text,
  add column if not exists covered boolean,
  add column if not exists slots integer check (slots is null or slots > 0),
  add column if not exists size_notes text;

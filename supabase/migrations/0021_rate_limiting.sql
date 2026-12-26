-- WattSpot: security hardening — rate limiting and statement timeout
--
-- A single Postgres-backed fixed-window counter, reused by every
-- rate-limited action (login, signup, password reset, bookings, payment
-- orders, feedback, reviews, geocoding, uploads). Chosen over an in-memory
-- limiter because Vercel's serverless functions are not guaranteed to reuse
-- the same process between requests (no shared memory across instances or
-- regions), and chosen over adding Upstash Redis because the app already
-- has a Postgres database on every request via Supabase — one more table
-- and function needs no new account, env vars, or billing relationship,
-- and the traffic this app sees (a college project, not production scale)
-- is trivial for Postgres to absorb per request.
--
-- The table itself is never exposed to anon/authenticated directly (RLS
-- enabled, no policies) — the only way to touch it is the SECURITY DEFINER
-- function below, so no one can read other callers' counters or reset their
-- own by writing to the table directly.

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 1,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_key text,
  p_window_seconds int,
  p_limit int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz;
  v_count int;
begin
  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  -- Opportunistic cleanup so the table doesn't grow forever — cheap enough
  -- to run unconditionally given this app's traffic.
  delete from public.rate_limits where window_start < clock_timestamp() - interval '1 day';

  insert into public.rate_limits as rl (key, window_start, count)
  values (p_key, v_window_start, 1)
  on conflict (key, window_start)
  do update set count = rl.count + 1
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

grant execute on function public.check_rate_limit(text, int, int) to anon, authenticated;

-- A runaway query (bad filter, accidental cross join, a raw REST call with
-- no limit) should time out instead of tying up a connection indefinitely.
alter role anon set statement_timeout = '8s';
alter role authenticated set statement_timeout = '8s';

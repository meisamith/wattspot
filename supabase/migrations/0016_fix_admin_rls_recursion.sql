-- WattSpot: fix infinite RLS recursion from the admin policies
-- "profiles_select_admin" (added in 0014) checks `exists (select ... from
-- profiles where is_admin)` directly inside a policy ON profiles — so
-- evaluating that one policy re-triggers RLS on profiles, which evaluates
-- the same policy again, forever. Any query touching profiles (directly or
-- via an admin policy's subquery on another table) recurses until Postgres
-- aborts with "infinite recursion detected in policy for relation ...".
--
-- Fix: do the admin check inside a SECURITY DEFINER function. Functions
-- like this run with the privileges of their owner, so the query inside
-- bypasses RLS entirely instead of re-entering it.

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select is_admin from public.profiles where id = uid), false);
$$;

grant execute on function public.is_admin(uuid) to anon, authenticated;

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select
  using (public.is_admin(auth.uid()));

drop policy if exists "spots_select_admin" on public.spots;
create policy "spots_select_admin"
  on public.spots for select
  using (public.is_admin(auth.uid()));

drop policy if exists "spots_update_admin" on public.spots;
create policy "spots_update_admin"
  on public.spots for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

drop policy if exists "bookings_select_admin" on public.bookings;
create policy "bookings_select_admin"
  on public.bookings for select
  using (public.is_admin(auth.uid()));

-- Also predates this fix (0007) and had the same latent risk once any
-- self-referential profiles policy existed — point it at the safe helper too.
drop policy if exists "feedback_select_admin" on public.feedback;
create policy "feedback_select_admin"
  on public.feedback for select
  using (public.is_admin(auth.uid()));

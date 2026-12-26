-- WattSpot: security hardening — pagination / unbounded-query limits
--
-- getAdminStats previously pulled every row of `bookings` into the app just
-- to sum two columns in JS — an unbounded SELECT that grows without limit
-- as the platform ages. Doing the sum in Postgres means the app never reads
-- more than two numbers back, no matter how many bookings exist.

create or replace function public.admin_booking_totals()
returns table (total_revenue numeric, platform_fees_earned numeric)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Not authorized';
  end if;

  return query
    select
      coalesce(sum(total), 0),
      coalesce(sum(platform_fee), 0)
    from public.bookings
    where status in ('confirmed', 'completed');
end;
$$;

grant execute on function public.admin_booking_totals() to authenticated;

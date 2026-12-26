-- WattSpot: functions + triggers

-- Auto-create a profile row whenever a new auth user signs up (email or OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep spots.avg_rating / review_count in sync when a review is inserted.
create or replace function public.handle_new_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.spots
  set
    avg_rating = round(
      ((avg_rating * review_count) + new.rating) / (review_count + 1), 2
    ),
    review_count = review_count + 1
  where id = new.spot_id;
  return new;
end;
$$;

drop trigger if exists on_review_created on public.reviews;
create trigger on_review_created
  after insert on public.reviews
  for each row execute function public.handle_new_review();

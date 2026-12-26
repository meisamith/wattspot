-- WattSpot: storage buckets
-- Both buckets are public-read; uploads are restricted to a folder named
-- after the uploader's own auth uid, e.g. spot-photos/<uid>/<file>.

insert into storage.buckets (id, name, public)
values ('spot-photos', 'spot-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "spot-photos_public_read" on storage.objects;
create policy "spot-photos_public_read"
  on storage.objects for select
  using (bucket_id = 'spot-photos');

drop policy if exists "spot-photos_own_folder_insert" on storage.objects;
create policy "spot-photos_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "spot-photos_own_folder_update" on storage.objects;
create policy "spot-photos_own_folder_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "spot-photos_own_folder_delete" on storage.objects;
create policy "spot-photos_own_folder_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_own_folder_insert" on storage.objects;
create policy "avatars_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_own_folder_update" on storage.objects;
create policy "avatars_own_folder_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_own_folder_delete" on storage.objects;
create policy "avatars_own_folder_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

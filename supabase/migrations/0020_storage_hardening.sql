-- WattSpot: security hardening — storage uploads
-- The app's own upload route (src/app/api/upload/route.ts) is the only
-- *intended* way images get into these buckets — it checks real file bytes
-- (magic numbers), re-encodes with sharp, and writes a random filename. But
-- storage's own RLS policies are a separate boundary: anyone with the
-- public anon key and their own session JWT can call the Storage REST API
-- directly, skipping the app and its route entirely. These policies make
-- that direct path reject anything that isn't a reasonably-sized declared
-- image, as a second, independent gate — not a replacement for the
-- byte-level check, which only a server that can decode the image can do.

drop policy if exists "spot-photos_own_folder_insert" on storage.objects;
create policy "spot-photos_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'spot-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and coalesce(metadata ->> 'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

drop policy if exists "avatars_own_folder_insert" on storage.objects;
create policy "avatars_own_folder_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
    and coalesce(metadata ->> 'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

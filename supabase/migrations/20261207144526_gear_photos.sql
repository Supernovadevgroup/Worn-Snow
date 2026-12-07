alter table public.gear add column photo_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gear-photos', 'gear-photos', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;

create policy "Read own gear photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'gear-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Upload own gear photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'gear-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Replace own gear photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'gear-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'gear-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Delete own gear photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'gear-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

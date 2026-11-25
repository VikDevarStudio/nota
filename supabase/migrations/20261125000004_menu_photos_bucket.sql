-- FR-02: menu / restaurant photos. Public read; only the restaurant owner writes under "<restaurant_id>/...".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-photos', 'menu-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy menu_photos_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'menu-photos');

create policy menu_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-photos'
    and public.is_restaurant_owner(nullif((storage.foldername(name))[1], '')::uuid));

create policy menu_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'menu-photos'
    and public.is_restaurant_owner(nullif((storage.foldername(name))[1], '')::uuid));

create policy menu_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'menu-photos'
    and public.is_restaurant_owner(nullif((storage.foldername(name))[1], '')::uuid));

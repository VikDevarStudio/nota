-- Profiles get a public handle shown to restaurants ("siapa yang pesan"); email stays private.
alter table public.profiles add column username text unique check (username ~ '^[a-z0-9_.]{3,20}$');
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, username) on public.profiles to authenticated;

-- New users: name from sign-up form or Google ("full_name"/"name"). Role is never taken from metadata
-- (clients control it); owners are made by become_owner() on owner-app sign-in.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(nullif(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), ''), 60));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

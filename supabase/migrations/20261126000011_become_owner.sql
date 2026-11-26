-- One account, two apps: signing in to the owner app grants the owner role; the customer app stays usable.
create or replace function public.become_owner()
returns void language sql security definer set search_path = '' as $$
  update public.profiles set role = 'owner' where id = (select auth.uid()) and role <> 'owner';
$$;
revoke execute on function public.become_owner() from public, anon;
grant execute on function public.become_owner() to authenticated;

-- The 7-day trial starts only when the owner taps "Coba gratis 7 hari" (start_trial), not at restaurant creation.
-- New outlets have no access until they start the trial or pay. Existing outlets keep their current dates.
alter table public.restaurants alter column trial_ends_at drop default;
alter table public.restaurants alter column trial_ends_at drop not null;

create or replace function public.restaurant_active_until(r public.restaurants)
returns timestamptz language sql stable set search_path = '' as $$
  -- '-infinity' = never activated, so "< now()" is true and the outlet counts as inactive.
  select greatest(coalesce(r.trial_ends_at, '-infinity'::timestamptz), coalesce(r.paid_until, '-infinity'::timestamptz));
$$;

/** Owner starts the one-time free trial for their outlet. */
create or replace function public.start_trial()
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare r public.restaurants;
begin
  select * into r from public.restaurants where owner_id = (select auth.uid()) for update;
  if not found then raise exception 'Lengkapi profil restoran dulu' using errcode = 'P0001'; end if;
  if r.trial_ends_at is not null or r.paid_until is not null then
    raise exception 'Masa coba gratis sudah pernah dipakai' using errcode = 'P0001';
  end if;
  update public.restaurants set trial_ends_at = now() + interval '7 days' where id = r.id returning trial_ends_at into r.trial_ends_at;
  return r.trial_ends_at;
end $$;
revoke execute on function public.start_trial() from public, anon;
grant execute on function public.start_trial() to authenticated;

-- Paying adds 30 days after whatever access is left (trial or paid), or from now if none.
create or replace function public.apply_subscription_payment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; until timestamptz;
begin
  if new.subscription_restaurant_id is null or new.status <> 'lunas' or (tg_op = 'UPDATE' and old.status = 'lunas') then return new; end if;
  update public.restaurants r
     set paid_until = greatest(now(), coalesce(r.trial_ends_at, now()), coalesce(r.paid_until, now())) + interval '30 days'
   where r.id = new.subscription_restaurant_id
   returning r.owner_id, r.paid_until into owner, until;
  perform public.notify(owner, 'Langganan aktif', 'Terima kasih. Aktif sampai ' || to_char(until at time zone 'Asia/Jakarta', 'DD/MM/YYYY') || '.', '/owner/langganan');
  return new;
end $$;
revoke execute on function public.apply_subscription_payment() from public, anon, authenticated;

-- Sign-up form consent (checkbox) travels in user metadata; record it when the account is created.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, terms_accepted_at)
  values (
    new.id,
    left(nullif(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), ''), 60),
    case when new.raw_user_meta_data ->> 'terms_accepted' = 'true' then now() end
  );
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

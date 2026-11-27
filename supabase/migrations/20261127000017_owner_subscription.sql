-- Owner subscription (Rp249.000 / outlet / 30 days, per the business case) with a 7-day free trial.
-- No auto-renew: the owner pays each period manually; an expired outlet stops taking new orders/reservations.

alter table public.restaurants add column trial_ends_at timestamptz not null default (now() + interval '7 days');
alter table public.restaurants add column paid_until timestamptz;
-- Existing outlets (seed/pilot) start their trial today.
update public.restaurants set trial_ends_at = now() + interval '7 days';

/** End of the outlet's current access (trial or paid). */
create or replace function public.restaurant_active_until(r public.restaurants)
returns timestamptz language sql stable set search_path = '' as $$
  select greatest(r.trial_ends_at, coalesce(r.paid_until, r.trial_ends_at));
$$;

-- Subscription bills live in payments too (same Midtrans engine): exactly one target per payment.
alter table public.payments add column subscription_restaurant_id uuid references public.restaurants (id) on delete cascade;
alter table public.payments drop constraint payments_one_target;
alter table public.payments add constraint payments_one_target check (num_nonnulls(order_id, reservation_id, subscription_restaurant_id) = 1);
create unique index payments_one_open_per_subscription on public.payments (subscription_restaurant_id)
  where status = 'belum_bayar' and subscription_restaurant_id is not null;

drop policy payments_select on public.payments;
create policy payments_select on public.payments for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id
      and (o.customer_id = (select auth.uid()) or public.is_restaurant_owner(o.restaurant_id)))
    or exists (select 1 from public.reservations v where v.id = reservation_id
      and (v.customer_id = (select auth.uid()) or public.is_restaurant_owner(v.restaurant_id)))
    or (subscription_restaurant_id is not null and public.is_restaurant_owner(subscription_restaurant_id))
  );

-- A paid bill adds 30 days after whatever access is left (trial or paid), so paying early loses nothing.
create or replace function public.apply_subscription_payment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; until timestamptz;
begin
  if new.subscription_restaurant_id is null or new.status <> 'lunas' or (tg_op = 'UPDATE' and old.status = 'lunas') then return new; end if;
  update public.restaurants r
     set paid_until = greatest(now(), r.trial_ends_at, coalesce(r.paid_until, now())) + interval '30 days'
   where r.id = new.subscription_restaurant_id
   returning r.owner_id, r.paid_until into owner, until;
  perform public.notify(owner, 'Langganan aktif', 'Terima kasih. Aktif sampai ' || to_char(until at time zone 'Asia/Jakarta', 'DD/MM/YYYY') || '.', '/owner/langganan');
  return new;
end $$;
revoke execute on function public.apply_subscription_payment() from public, anon, authenticated;
create trigger payments_apply_subscription after insert or update of status on public.payments
  for each row execute function public.apply_subscription_payment();

-- Expired outlets can't take new orders or reservations (covers create_order / create_reservation and any other path).
create or replace function public.require_active_restaurant()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.restaurants;
begin
  select * into r from public.restaurants where id = new.restaurant_id;
  if public.restaurant_active_until(r) < now() then
    raise exception 'Restoran ini sedang tidak menerima pesanan' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.require_active_restaurant() from public, anon, authenticated;
create trigger orders_require_active before insert on public.orders for each row execute function public.require_active_restaurant();
create trigger reservations_require_active before insert on public.reservations for each row execute function public.require_active_restaurant();

-- Owners can't reopen an expired outlet; billing columns are never client-writable (no column grant).
create or replace function public.guard_restaurant_open()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and new.is_open and not old.is_open and public.restaurant_active_until(new) < now() then
    raise exception 'Langganan berakhir. Perpanjang dulu untuk membuka restoran.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.guard_restaurant_open() from public, anon, authenticated;
create trigger restaurants_guard_open before update of is_open on public.restaurants for each row execute function public.guard_restaurant_open();

-- Daily: close expired outlets and remind owners 3 days before / on expiry.
create or replace function public.subscription_daily()
returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  update public.restaurants x set is_open = false where x.is_open and public.restaurant_active_until(x) < now();
  for r in select x.id, x.owner_id, public.restaurant_active_until(x) as until from public.restaurants x loop
    if r.until > now() + interval '2 days' and r.until <= now() + interval '3 days' then
      perform public.notify(r.owner_id, 'Langganan segera berakhir', 'Aktif sampai ' || to_char(r.until at time zone 'Asia/Jakarta', 'DD/MM/YYYY') || '. Perpanjang Rp249.000 agar tetap menerima pesanan.', '/owner/langganan');
    elsif r.until <= now() and r.until > now() - interval '1 day' then
      perform public.notify(r.owner_id, 'Langganan berakhir', 'Restoran berhenti menerima pesanan. Perpanjang untuk membuka lagi.', '/owner/langganan');
    end if;
  end loop;
end $$;
revoke execute on function public.subscription_daily() from public, anon, authenticated;

do $$ begin
  perform cron.schedule('subscription-daily', '0 1 * * *', 'select public.subscription_daily()');
exception when others then raise notice 'pg_cron unavailable: %', sqlerrm;
end $$;

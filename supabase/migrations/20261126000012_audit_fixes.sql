-- Security audit fixes (2026-11-26).

-- 1) Codes are per restaurant (global unique let one restaurant block another's counter).
alter table public.orders drop constraint orders_code_key;
alter table public.orders add constraint orders_restaurant_code_key unique (restaurant_id, code);
alter table public.reservations drop constraint reservations_code_key;
alter table public.reservations add constraint reservations_restaurant_code_key unique (restaurant_id, code);

-- 2) Owners can't seed internal counters/flags when creating a restaurant.
revoke insert on public.restaurants from authenticated;
grant insert (owner_id, name, slug, address, cuisine, photo_url, opening_hours, order_prefix, setup_step) on public.restaurants to authenticated;

-- 3) Owners' bank / e-wallet numbers are not public (owner reads them server-side).
revoke select on public.payment_settings from anon, authenticated;
grant select (restaurant_id, online_enabled, qris, transfer, ewallet) on public.payment_settings to anon, authenticated;

-- 4) One open deposit bill per reservation (double tap = one Snap bill).
create unique index if not exists payments_one_open_per_reservation on public.payments (reservation_id)
  where status = 'belum_bayar' and reservation_id is not null;

-- 5) Order guard: customer can't cancel with an open bill; cancel_reason only with a cancel.
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); is_owner boolean; ok boolean := false;
begin
  if actor is not null and new.cancel_reason is distinct from old.cancel_reason and new.status <> 'dibatalkan' then
    raise exception 'Alasan batal hanya bisa diisi saat membatalkan' using errcode = 'P0001';
  end if;
  if actor is null or new.status = old.status then
    null;
  else
    is_owner := public.is_restaurant_owner(old.restaurant_id);
    if is_owner then
      ok := (old.status::text || '>' || new.status::text) in (
        'baru>diproses', 'diproses>siap', 'siap>selesai', 'baru>dibatalkan', 'diproses>dibatalkan');
    elsif actor = old.customer_id then
      -- No cancel while a bill is paid or still payable (the app closes open bills first).
      ok := (old.status = 'baru' and new.status = 'dibatalkan')
        and not exists (select 1 from public.payments p where p.order_id = old.id and p.status in ('lunas', 'belum_bayar'));
    end if;
    if not ok then
      raise exception 'Perubahan status % → % tidak diizinkan', old.status, new.status using errcode = 'P0001';
    end if;
  end if;

  if new.status <> old.status then
    case new.status
      when 'diproses' then new.accepted_at := coalesce(new.accepted_at, now());
      when 'siap' then new.ready_at := coalesce(new.ready_at, now());
      when 'selesai' then new.completed_at := coalesce(new.completed_at, now());
                          new.ready_at := coalesce(new.ready_at, now());
      when 'dibatalkan' then
        new.cancelled_at := now();
        new.cancelled_by := case when actor is not null and actor = old.customer_id then 'customer'::public.user_role
                                 else 'owner'::public.user_role end;
      else null;
    end case;
  end if;
  return new;
end $$;
revoke execute on function public.guard_order_update() from public, anon, authenticated;

-- 6) Reservation guard: customers can't assign tables; no cancel while a deposit bill is open.
create or replace function public.guard_reservation_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); ok boolean := false;
begin
  if new.status = 'dikonfirmasi' and (new.table_id is null or not exists (
      select 1 from public.tables t where t.id = new.table_id and t.restaurant_id = new.restaurant_id and t.capacity >= new.party_size)) then
    raise exception 'Pilih meja yang muat untuk % orang', new.party_size using errcode = 'P0001';
  end if;
  -- Only the restaurant's owner picks tables, and only its own tables.
  if actor is not null and new.table_id is distinct from old.table_id and (not public.is_restaurant_owner(old.restaurant_id)
      or (new.table_id is not null and not exists (select 1 from public.tables t where t.id = new.table_id and t.restaurant_id = old.restaurant_id))) then
    raise exception 'Meja tidak valid' using errcode = 'P0001';
  end if;
  if actor is null or new.status = old.status then return new; end if;
  if public.is_restaurant_owner(old.restaurant_id) then
    ok := (old.status::text || '>' || new.status::text) in (
      'menunggu>dikonfirmasi', 'dikonfirmasi>selesai', 'menunggu>dibatalkan', 'dikonfirmasi>dibatalkan');
  elsif actor = old.customer_id then
    ok := old.status in ('menunggu', 'dikonfirmasi') and new.status = 'dibatalkan'
      and not exists (select 1 from public.payments p where p.reservation_id = old.id and p.status in ('lunas', 'belum_bayar'));
  end if;
  if not ok then
    raise exception 'Perubahan status reservasi % → % tidak diizinkan', old.status, new.status using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.guard_reservation_update() from public, anon, authenticated;

-- 7) Pickup time within a week (was unbounded).
alter table public.orders add constraint orders_pickup_within_week check (pickup_at is null or pickup_at <= created_at + interval '7 days');
-- shortcut: create_reservation's free-slot check is read-then-insert; two simultaneous bookings can both pass,
-- but the owner can still confirm only one per table (unique index). Add a row lock if double-booking shows up.

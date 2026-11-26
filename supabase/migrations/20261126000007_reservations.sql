-- FR-09: reservations go through create_reservation() (slot validation); deposit is paid via payments.reservation_id.

revoke insert on public.reservations from authenticated;

-- A table cannot hold two active reservations for the same slot.
create unique index reservations_one_per_table_slot on public.reservations (table_id, date, time)
  where table_id is not null and status in ('menunggu', 'dikonfirmasi');

create or replace function public.create_reservation(p_restaurant_id uuid, p_date date, p_time time, p_party_size integer, p_note text default null)
returns public.reservations language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  r public.restaurants;
  h jsonb;
  today date := (now() at time zone 'Asia/Jakarta')::date;
  free integer;
  v public.reservations;
begin
  if uid is null then raise exception 'Harus masuk dulu' using errcode = '28000'; end if;
  select * into r from public.restaurants where id = p_restaurant_id;
  if not found then raise exception 'Restoran tidak ditemukan'; end if;
  if p_party_size < 1 or p_party_size > 20 then raise exception 'Jumlah orang 1 sampai 20'; end if;
  if p_date < today or p_date > today + 30 then raise exception 'Tanggal reservasi maksimal 30 hari ke depan'; end if;
  if p_date = today and p_time <= (now() at time zone 'Asia/Jakarta')::time then raise exception 'Jam sudah lewat'; end if;
  h := r.opening_hours -> lower(to_char(p_date, 'dy'));
  if h is null or p_time < (h ->> 'open')::time or p_time >= (h ->> 'close')::time then
    raise exception 'Restoran tutup di jam itu';
  end if;
  -- shortcut: a slot = exact date+time; overlapping meals are not modelled. Upgrade to time ranges if restaurants ask.
  select count(*) - (select count(*) from public.reservations x
                     where x.restaurant_id = r.id and x.date = p_date and x.time = p_time and x.status in ('menunggu', 'dikonfirmasi'))
    into free
    from public.tables t where t.restaurant_id = r.id and t.active and t.reservable and t.capacity >= p_party_size;
  if free <= 0 then raise exception 'Slot penuh, pilih jam lain'; end if;

  insert into public.reservations (restaurant_id, customer_id, date, time, party_size, note, code)
  values (r.id, uid, p_date, p_time, p_party_size, nullif(trim(p_note), ''), '')
  returning * into v;
  return v;
end $$;
revoke execute on function public.create_reservation(uuid, date, time, integer, text) from public, anon;
grant execute on function public.create_reservation(uuid, date, time, integer, text) to authenticated;

-- Owner must pick a fitting table to confirm; customer can't cancel after paying the deposit.
create or replace function public.guard_reservation_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); ok boolean := false;
begin
  if new.status = 'dikonfirmasi' and (new.table_id is null or not exists (
      select 1 from public.tables t where t.id = new.table_id and t.restaurant_id = new.restaurant_id and t.capacity >= new.party_size)) then
    raise exception 'Pilih meja yang muat untuk % orang', new.party_size using errcode = 'P0001';
  end if;
  if actor is null or new.status = old.status then return new; end if;
  if public.is_restaurant_owner(old.restaurant_id) then
    ok := (old.status::text || '>' || new.status::text) in (
      'menunggu>dikonfirmasi', 'dikonfirmasi>selesai', 'menunggu>dibatalkan', 'dikonfirmasi>dibatalkan');
  elsif actor = old.customer_id then
    ok := old.status in ('menunggu', 'dikonfirmasi') and new.status = 'dibatalkan'
      and not exists (select 1 from public.payments p where p.reservation_id = old.id and p.status = 'lunas');
  end if;
  if not ok then
    raise exception 'Perubahan status reservasi % → % tidak diizinkan', old.status, new.status using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.guard_reservation_update() from public, anon, authenticated;

-- Payment notifications now also cover reservation deposits.
create or replace function public.notify_payment_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare o public.orders; v public.reservations; owner uuid;
begin
  if new.status <> 'lunas' or (tg_op = 'UPDATE' and old.status = 'lunas') then return new; end if;
  if new.order_id is not null then
    select * into o from public.orders where id = new.order_id;
    select r.owner_id into owner from public.restaurants r where r.id = o.restaurant_id;
    perform public.notify(owner, 'Pembayaran masuk', 'Pesanan ' || o.code || ' lunas.', '/owner/pesanan/' || o.id);
    perform public.notify(o.customer_id, 'Pembayaran berhasil', 'Pesanan ' || o.code || ' lunas.', '/pesanan/' || o.id);
  elsif new.reservation_id is not null then
    select * into v from public.reservations where id = new.reservation_id;
    select r.owner_id into owner from public.restaurants r where r.id = v.restaurant_id;
    perform public.notify(owner, 'Deposit reservasi masuk', 'Reservasi ' || v.code || ' sudah bayar deposit.', '/owner/reservasi');
    perform public.notify(v.customer_id, 'Deposit berhasil', 'Reservasi ' || v.code || ' menunggu konfirmasi restoran.', '/reservasi/' || v.id);
  end if;
  return new;
end $$;
revoke execute on function public.notify_payment_change() from public, anon, authenticated;

-- Reservation notification links point to the new pages.
create or replace function public.notify_reservation_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; label text;
begin
  select r.owner_id into owner from public.restaurants r where r.id = new.restaurant_id;
  if tg_op = 'INSERT' then
    perform public.notify(owner, 'Reservasi baru', new.code || ' · ' || new.party_size || ' orang · ' || to_char(new.date + new.time, 'DD/MM HH24.MI'), '/owner/reservasi');
  elsif new.status <> old.status then
    label := case new.status
      when 'dikonfirmasi' then 'Reservasi dikonfirmasi'
      when 'selesai' then 'Reservasi selesai'
      when 'dibatalkan' then 'Reservasi dibatalkan'
      else 'Status reservasi berubah' end;
    perform public.notify(new.customer_id, label, 'Reservasi ' || new.code || '.', '/reservasi/' || new.id);
  end if;
  return new;
end $$;
revoke execute on function public.notify_reservation_change() from public, anon, authenticated;

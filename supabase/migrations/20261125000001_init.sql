-- Nota: initial schema, RLS, triggers. Covers FR-01..FR-14 + Sprint 4 (queue) columns.
-- Rules: prices and totals are computed in the database, never trusted from the client.

-- ─── Enums ───────────────────────────────────────────────────────────────
create type public.user_role as enum ('customer', 'owner');
create type public.order_type as enum ('dine_in', 'bawa_pulang');
create type public.order_status as enum ('baru', 'diproses', 'siap', 'selesai', 'dibatalkan');
create type public.payment_status as enum ('belum_bayar', 'lunas', 'gagal', 'kedaluwarsa');
create type public.payment_method as enum ('qris', 'transfer', 'ewallet');
create type public.reservation_status as enum ('menunggu', 'dikonfirmasi', 'selesai', 'dibatalkan');

-- ─── Tables ──────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade, -- one outlet per owner (no multi-cabang)
  name text not null check (length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  address text,
  cuisine text,
  photo_url text,
  is_open boolean not null default false,
  opening_hours jsonb not null default '{}'::jsonb, -- {"mon":{"open":"08:00","close":"21:00"}, ...}; missing day = closed
  order_prefix char(1) not null default 'A' check (order_prefix ~ '^[A-Z]$'),
  order_seq integer not null default 0,
  reservation_seq integer not null default 0,
  setup_step smallint not null default 0 check (setup_step between 0 and 3), -- NFR-06: 0 profil, 1 menu, 2 meja, 3 selesai
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (length(name) between 1 and 40),
  sort integer not null default 0,
  unique (restaurant_id, name)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  name text not null check (length(name) between 1 and 80),
  description text,
  price integer not null check (price >= 0 and price <= 10000000),
  photo_url text,
  is_available boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  number integer not null check (number between 1 and 999),
  capacity integer not null check (capacity between 1 and 50),
  reservable boolean not null default true,
  active boolean not null default true,
  qr_token text not null unique default replace(gen_random_uuid()::text, '-', ''), -- Sprint 4: /m/[qrToken]
  unique (restaurant_id, number)
);

create table public.payment_settings (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  online_enabled boolean not null default true,
  qris boolean not null default true,
  transfer boolean not null default true,
  ewallet boolean not null default true,
  bank_name text,
  bank_account text,
  bank_holder text,
  ewallet_number text
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  restaurant_id uuid not null references public.restaurants (id) on delete restrict,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  type public.order_type not null,
  table_id uuid references public.tables (id) on delete set null,
  status public.order_status not null default 'baru',
  note text check (length(note) <= 200),
  total integer not null default 0 check (total >= 0),
  pickup_at timestamptz,          -- Sprint 4: pre-order bawa pulang
  accepted_at timestamptz,        -- Sprint 4: waiting-time metrics
  ready_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  cancelled_by public.user_role,
  payment_attempts smallint not null default 0 check (payment_attempts between 0 and 3), -- FR-13: max 3 tries
  created_at timestamptz not null default now(),
  constraint orders_table_matches_type check (
    (type = 'dine_in') or (type = 'bawa_pulang' and table_id is null)
  )
);
create index orders_restaurant_created_idx on public.orders (restaurant_id, created_at desc);
create index orders_customer_created_idx on public.orders (customer_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  name text not null,              -- snapshot at order time
  unit_price integer not null check (unit_price >= 0),
  qty integer not null check (qty between 1 and 99),
  subtotal integer generated always as (unit_price * qty) stored
);
create index order_items_order_idx on public.order_items (order_id);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  restaurant_id uuid not null references public.restaurants (id) on delete restrict,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  date date not null,
  time time not null,
  party_size integer not null check (party_size between 1 and 20),
  table_id uuid references public.tables (id) on delete set null, -- assigned by the restaurant
  status public.reservation_status not null default 'menunggu',
  deposit integer not null default 50000 check (deposit >= 0), -- deducted from the bill
  note text check (length(note) <= 200),
  created_at timestamptz not null default now()
);
create index reservations_restaurant_date_idx on public.reservations (restaurant_id, date);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete cascade,
  reservation_id uuid references public.reservations (id) on delete cascade,
  method public.payment_method not null,
  status public.payment_status not null default 'belum_bayar',
  amount integer not null check (amount >= 0),
  gateway_ref text unique,
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payments_one_target check ((order_id is null) <> (reservation_id is null))
);
create index payments_order_idx on public.payments (order_id);
create index payments_reservation_idx on public.payments (reservation_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- ─── Helpers ─────────────────────────────────────────────────────────────
create or replace function public.is_restaurant_owner(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.restaurants r where r.id = rid and r.owner_id = (select auth.uid()));
$$;

create or replace function public.current_role_is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner');
$$;

create or replace function public.notify(uid uuid, t text, b text, l text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, body, link) values (uid, t, b, l);
$$;
revoke execute on function public.notify(uuid, text, text, text) from public, anon, authenticated;

-- ─── New auth user → profile ─────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'owner' then 'owner'::public.user_role else 'customer'::public.user_role end,
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Codes: A-0412 (per restaurant prefix), R-0219 ───────────────────────
create or replace function public.assign_order_code()
returns trigger language plpgsql security definer set search_path = '' as $$
declare p char(1); s integer;
begin
  update public.restaurants set order_seq = order_seq + 1 where id = new.restaurant_id
    returning order_prefix, order_seq into p, s;
  new.code := p || '-' || lpad(s::text, 4, '0');
  return new;
end $$;
create trigger orders_assign_code before insert on public.orders
  for each row execute function public.assign_order_code();

create or replace function public.assign_reservation_code()
returns trigger language plpgsql security definer set search_path = '' as $$
declare s integer;
begin
  update public.restaurants set reservation_seq = reservation_seq + 1 where id = new.restaurant_id
    returning reservation_seq into s;
  new.code := 'R-' || lpad(s::text, 4, '0');
  return new;
end $$;
create trigger reservations_assign_code before insert on public.reservations
  for each row execute function public.assign_reservation_code();

-- ─── Order status state machine (FR-05, FR-10) ───────────────────────────
-- owner:    baru→diproses→siap→selesai, baru|diproses→dibatalkan
-- customer: baru→dibatalkan
-- service role / SQL editor (auth.uid() is null): unrestricted (webhooks, admin).
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); is_owner boolean; ok boolean := false;
begin
  if actor is null or new.status = old.status then
    -- fall through to timestamp bookkeeping
    null;
  else
    is_owner := public.is_restaurant_owner(old.restaurant_id);
    if is_owner then
      ok := (old.status::text || '>' || new.status::text) in (
        'baru>diproses', 'diproses>siap', 'siap>selesai', 'baru>dibatalkan', 'diproses>dibatalkan');
    elsif actor = old.customer_id then
      ok := (old.status = 'baru' and new.status = 'dibatalkan');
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
create trigger orders_guard before update on public.orders
  for each row execute function public.guard_order_update();

-- ─── Reservation status rules (FR-09) ────────────────────────────────────
create or replace function public.guard_reservation_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); ok boolean := false;
begin
  if actor is null or new.status = old.status then return new; end if;
  if public.is_restaurant_owner(old.restaurant_id) then
    ok := (old.status::text || '>' || new.status::text) in (
      'menunggu>dikonfirmasi', 'dikonfirmasi>selesai', 'menunggu>dibatalkan', 'dikonfirmasi>dibatalkan');
  elsif actor = old.customer_id then
    ok := (old.status in ('menunggu', 'dikonfirmasi') and new.status = 'dibatalkan');
  end if;
  if not ok then
    raise exception 'Perubahan status reservasi % → % tidak diizinkan', old.status, new.status using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger reservations_guard before update on public.reservations
  for each row execute function public.guard_reservation_update();

-- ─── Notifications (FR-11) ───────────────────────────────────────────────
create or replace function public.notify_order_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; label text;
begin
  select r.owner_id into owner from public.restaurants r where r.id = new.restaurant_id;
  if tg_op = 'INSERT' then
    perform public.notify(owner, 'Pesanan baru', 'Pesanan ' || new.code || ' masuk.', '/owner/pesanan/' || new.id);
    perform public.notify(new.customer_id, 'Pesanan terkirim', 'Pesanan ' || new.code || ' menunggu pembayaran.', '/pesanan/' || new.id);
  elsif new.status <> old.status then
    label := case new.status
      when 'diproses' then 'Pesanan diproses'
      when 'siap' then 'Pesanan siap'
      when 'selesai' then 'Pesanan selesai'
      when 'dibatalkan' then 'Pesanan dibatalkan'
      else 'Status pesanan berubah' end;
    perform public.notify(new.customer_id, label, 'Pesanan ' || new.code || '.', '/pesanan/' || new.id);
    if new.status = 'dibatalkan' and new.cancelled_by = 'customer' then
      perform public.notify(owner, 'Pesanan dibatalkan pelanggan', 'Pesanan ' || new.code || ' dibatalkan.', '/owner/pesanan/' || new.id);
    end if;
  end if;
  return new;
end $$;
create trigger orders_notify after insert or update of status on public.orders
  for each row execute function public.notify_order_change();

create or replace function public.notify_reservation_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; label text;
begin
  select r.owner_id into owner from public.restaurants r where r.id = new.restaurant_id;
  if tg_op = 'INSERT' then
    perform public.notify(owner, 'Reservasi baru', new.code || ' · ' || new.party_size || ' orang · ' || to_char(new.date + new.time, 'DD/MM HH24.MI'), '/owner/meja');
  elsif new.status <> old.status then
    label := case new.status
      when 'dikonfirmasi' then 'Reservasi dikonfirmasi'
      when 'selesai' then 'Reservasi selesai'
      when 'dibatalkan' then 'Reservasi dibatalkan'
      else 'Status reservasi berubah' end;
    perform public.notify(new.customer_id, label, 'Reservasi ' || new.code || '.', '/reservasi');
  end if;
  return new;
end $$;
create trigger reservations_notify after insert or update of status on public.reservations
  for each row execute function public.notify_reservation_change();

create or replace function public.notify_payment_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare o public.orders; owner uuid;
begin
  if new.status = 'lunas' and (tg_op = 'INSERT' or old.status <> 'lunas') and new.order_id is not null then
    select * into o from public.orders where id = new.order_id;
    select r.owner_id into owner from public.restaurants r where r.id = o.restaurant_id;
    perform public.notify(owner, 'Pembayaran masuk', 'Pesanan ' || o.code || ' lunas.', '/owner/pesanan/' || o.id);
    perform public.notify(o.customer_id, 'Pembayaran berhasil', 'Pesanan ' || o.code || ' lunas.', '/pesanan/' || o.id);
  end if;
  return new;
end $$;
create trigger payments_notify after insert or update of status on public.payments
  for each row execute function public.notify_payment_change();

-- ─── Create order (FR-08): server computes prices ────────────────────────
-- items: [{"menu_item_id": "...", "qty": 2}, ...]
create or replace function public.create_order(
  p_restaurant_id uuid,
  p_type public.order_type,
  p_table_id uuid,
  p_items jsonb,
  p_note text default null,
  p_pickup_at timestamptz default null
) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  r public.restaurants;
  o public.orders;
  line record;
  n_lines integer := 0;
  grand integer := 0;
begin
  if uid is null then raise exception 'Harus masuk dulu' using errcode = '28000'; end if;
  select * into r from public.restaurants where id = p_restaurant_id;
  if not found then raise exception 'Restoran tidak ditemukan'; end if;
  if not r.is_open then raise exception 'Restoran sedang tutup'; end if;

  if p_type = 'dine_in' then
    if p_table_id is null or not exists (
      select 1 from public.tables t where t.id = p_table_id and t.restaurant_id = r.id and t.active) then
      raise exception 'Meja tidak tersedia';
    end if;
  else
    p_table_id := null;
    if p_pickup_at is not null and p_pickup_at < now() then raise exception 'Jam ambil sudah lewat'; end if;
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong';
  end if;

  insert into public.orders (restaurant_id, customer_id, type, table_id, note, pickup_at, code)
  values (r.id, uid, p_type, p_table_id, nullif(trim(p_note), ''), case when p_type = 'bawa_pulang' then p_pickup_at end, '')
  returning * into o;

  for line in
    select m.id, m.name, m.price, sum((i ->> 'qty')::int)::int as qty
    from jsonb_array_elements(p_items) i
    join public.menu_items m on m.id = (i ->> 'menu_item_id')::uuid
    where m.restaurant_id = r.id and m.is_available
    group by m.id, m.name, m.price
  loop
    if line.qty < 1 or line.qty > 99 then raise exception 'Jumlah tidak valid'; end if;
    insert into public.order_items (order_id, menu_item_id, name, unit_price, qty)
    values (o.id, line.id, line.name, line.price, line.qty);
    n_lines := n_lines + 1;
    grand := grand + line.price * line.qty;
  end loop;

  if n_lines <> (select count(distinct i ->> 'menu_item_id') from jsonb_array_elements(p_items) i) then
    raise exception 'Ada menu yang habis atau tidak dikenal';
  end if;

  update public.orders set total = grand where id = o.id returning * into o;
  return o;
end $$;
revoke execute on function public.create_order(uuid, public.order_type, uuid, jsonb, text, timestamptz) from public, anon;
grant execute on function public.create_order(uuid, public.order_type, uuid, jsonb, text, timestamptz) to authenticated;

-- ─── Row Level Security ──────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.tables enable row level security;
alter table public.payment_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reservations enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;

-- profiles: own row; owners can read customers who ordered/reserved with them.
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_select_my_customers on public.profiles for select to authenticated
  using (exists (
    select 1 from public.orders o join public.restaurants r on r.id = o.restaurant_id
    where o.customer_id = profiles.id and r.owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.reservations v join public.restaurants r on r.id = v.restaurant_id
    where v.customer_id = profiles.id and r.owner_id = (select auth.uid())
  ));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated; -- role is not self-editable

-- restaurants & menu data: public read; owner writes.
create policy restaurants_read on public.restaurants for select to anon, authenticated using (true);
create policy restaurants_insert on public.restaurants for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.current_role_is_owner());
create policy restaurants_update on public.restaurants for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke update on public.restaurants from anon, authenticated;
grant update (name, slug, address, cuisine, photo_url, is_open, opening_hours, setup_step) on public.restaurants to authenticated;

create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_write on public.categories for all to authenticated
  using (public.is_restaurant_owner(restaurant_id)) with check (public.is_restaurant_owner(restaurant_id));

create policy menu_items_read on public.menu_items for select to anon, authenticated using (true);
create policy menu_items_write on public.menu_items for all to authenticated
  using (public.is_restaurant_owner(restaurant_id)) with check (public.is_restaurant_owner(restaurant_id));

create policy tables_read on public.tables for select to anon, authenticated using (true);
create policy tables_write on public.tables for all to authenticated
  using (public.is_restaurant_owner(restaurant_id)) with check (public.is_restaurant_owner(restaurant_id));

create policy payment_settings_read on public.payment_settings for select to anon, authenticated using (true);
create policy payment_settings_write on public.payment_settings for all to authenticated
  using (public.is_restaurant_owner(restaurant_id)) with check (public.is_restaurant_owner(restaurant_id));

-- orders: customer sees own, owner sees restaurant's. Insert only via create_order().
create policy orders_select on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or public.is_restaurant_owner(restaurant_id));
create policy orders_update on public.orders for update to authenticated
  using (customer_id = (select auth.uid()) or public.is_restaurant_owner(restaurant_id))
  with check (customer_id = (select auth.uid()) or public.is_restaurant_owner(restaurant_id));
revoke insert, update, delete on public.orders from anon, authenticated;
grant update (status, cancel_reason) on public.orders to authenticated;

create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
    and (o.customer_id = (select auth.uid()) or public.is_restaurant_owner(o.restaurant_id))));
revoke insert, update, delete on public.order_items from anon, authenticated;

-- reservations: customer creates own; owner confirms / assigns table.
create policy reservations_select on public.reservations for select to authenticated
  using (customer_id = (select auth.uid()) or public.is_restaurant_owner(restaurant_id));
create policy reservations_insert on public.reservations for insert to authenticated
  with check (customer_id = (select auth.uid()) and status = 'menunggu' and table_id is null);
create policy reservations_update on public.reservations for update to authenticated
  using (customer_id = (select auth.uid()) or public.is_restaurant_owner(restaurant_id))
  with check (customer_id = (select auth.uid()) or public.is_restaurant_owner(restaurant_id));
revoke update, delete on public.reservations from anon, authenticated;
grant update (status, table_id) on public.reservations to authenticated;
revoke insert on public.reservations from anon;
revoke insert on public.reservations from authenticated;
grant insert (restaurant_id, customer_id, date, time, party_size, note) on public.reservations to authenticated;

-- payments: read-only for clients; written by the server (service role) after Midtrans webhook.
create policy payments_select on public.payments for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id
      and (o.customer_id = (select auth.uid()) or public.is_restaurant_owner(o.restaurant_id)))
    or exists (select 1 from public.reservations v where v.id = reservation_id
      and (v.customer_id = (select auth.uid()) or public.is_restaurant_owner(v.restaurant_id)))
  );
revoke insert, update, delete on public.payments from anon, authenticated;

-- notifications: own only; can mark read.
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke insert, update, delete on public.notifications from anon, authenticated;
grant update (read) on public.notifications to authenticated;

-- ─── Realtime ────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.orders, public.payments, public.notifications, public.reservations;

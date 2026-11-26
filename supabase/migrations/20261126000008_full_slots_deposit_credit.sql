-- 1) Which times are full for a date + party size (no reservation details exposed).
create or replace function public.reservation_full_slots(p_restaurant_id uuid, p_date date, p_party_size integer)
returns setof time language sql stable security definer set search_path = '' as $$
  select x.time
  from public.reservations x
  where x.restaurant_id = p_restaurant_id and x.date = p_date and x.status in ('menunggu', 'dikonfirmasi')
  group by x.time
  having count(*) >= (select count(*) from public.tables t
                      where t.restaurant_id = p_restaurant_id and t.active and t.reservable and t.capacity >= p_party_size);
$$;
revoke execute on function public.reservation_full_slots(uuid, date, integer) from public, anon;
grant execute on function public.reservation_full_slots(uuid, date, integer) to authenticated;

-- 2) A paid deposit of a confirmed reservation for today is deducted once from the customer's order there.
alter table public.orders add column discount integer not null default 0 check (discount >= 0);
alter table public.orders add column deposit_reservation_id uuid references public.reservations (id) on delete set null;
create unique index orders_one_per_deposit on public.orders (deposit_reservation_id)
  where deposit_reservation_id is not null and status <> 'dibatalkan';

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
  dep record;
  credit integer := 0;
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

  -- Deposit credit: today's confirmed reservation here, deposit paid, not used by another live order.
  select v.id, v.deposit, p.method into dep
  from public.reservations v
  join public.payments p on p.reservation_id = v.id and p.status = 'lunas'
  where v.customer_id = uid and v.restaurant_id = r.id and v.status = 'dikonfirmasi'
    and v.date = (now() at time zone 'Asia/Jakarta')::date
    and not exists (select 1 from public.orders x where x.deposit_reservation_id = v.id and x.status <> 'dibatalkan')
  order by v.time limit 1;
  if dep.id is not null then credit := least(dep.deposit, grand); end if;

  update public.orders
    set total = grand - credit, discount = credit, deposit_reservation_id = case when credit > 0 then dep.id end
    where id = o.id returning * into o;

  -- Fully covered by the deposit: nothing left to pay online.
  if credit > 0 and o.total = 0 then
    insert into public.payments (order_id, method, status, amount, paid_at, gateway_status)
    values (o.id, dep.method, 'lunas', 0, now(), 'covered_by_deposit');
  end if;
  return o;
end $$;
revoke execute on function public.create_order(uuid, public.order_type, uuid, jsonb, text, timestamptz) from public, anon;
grant execute on function public.create_order(uuid, public.order_type, uuid, jsonb, text, timestamptz) to authenticated;

-- One active reservation per customer per restaurant per day (stops duplicate unpaid bookings).
create or replace function public.create_reservation(p_restaurant_id uuid, p_date date, p_time time, p_party_size integer, p_note text default null)
returns public.reservations language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  r public.restaurants;
  h jsonb;
  today date := (now() at time zone 'Asia/Jakarta')::date;
  free integer;
  v public.reservations;
  dup text;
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
  select x.code into dup from public.reservations x
    where x.customer_id = uid and x.restaurant_id = r.id and x.date = p_date and x.status in ('menunggu', 'dikonfirmasi') limit 1;
  if dup is not null then raise exception 'Kamu sudah punya reservasi % di tanggal ini', dup; end if;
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

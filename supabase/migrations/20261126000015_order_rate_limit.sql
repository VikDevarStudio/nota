-- Abuse limit: one account can't flood restaurants with orders (notifications, Midtrans bills).
create or replace function public.limit_order_rate()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.customer_id is not null and (
    select count(*) from public.orders o where o.customer_id = new.customer_id and o.created_at > now() - interval '10 minutes'
  ) >= 10 then
    raise exception 'Terlalu banyak pesanan dalam waktu singkat. Tunggu beberapa menit.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.limit_order_rate() from public, anon, authenticated;
create trigger orders_rate_limit before insert on public.orders for each row execute function public.limit_order_rate();

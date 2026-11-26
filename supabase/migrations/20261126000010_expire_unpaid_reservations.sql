-- Unpaid reservations hold a table for 15 minutes only (longer only while a live Midtrans bill exists).
create or replace function public.expire_unpaid_reservations()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  with gone as (
    update public.reservations v set status = 'dibatalkan'
    where v.status in ('menunggu', 'dikonfirmasi') and v.deposit > 0
      and v.created_at < now() - interval '15 minutes'
      and not exists (select 1 from public.payments p where p.reservation_id = v.id
                      and (p.status = 'lunas' or (p.status = 'belum_bayar' and p.created_at > now() - interval '15 minutes')))
    returning v.id
  ), closed as (
    update public.payments p set status = 'kedaluwarsa' from gone where p.reservation_id = gone.id and p.status = 'belum_bayar'
  )
  select count(*) into n from gone;
  return n;
end $$;
revoke execute on function public.expire_unpaid_reservations() from public, anon, authenticated;

-- Run every minute where pg_cron exists (Supabase); the local PGlite test DB just skips this.
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('expire-unpaid-reservations', '* * * * *', 'select public.expire_unpaid_reservations()');
exception when others then raise notice 'pg_cron unavailable: %', sqlerrm;
end $$;

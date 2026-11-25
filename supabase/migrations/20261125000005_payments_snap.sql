-- FR-13: Midtrans Snap (sandbox). payments.id doubles as the Midtrans order_id; gateway_ref keeps the Snap token.
alter table public.payments add column redirect_url text;
alter table public.payments add column gateway_status text; -- raw Midtrans transaction_status, for debugging / UAT evidence

-- At most one open (belum_bayar) payment per order: a new attempt must close the previous one first.
create unique index payments_one_open_per_order on public.payments (order_id) where status = 'belum_bayar' and order_id is not null;

-- Account deletion (privacy): the person's profile goes; their past orders/reservations stay for the
-- restaurant's records but no longer point to anyone.
alter table public.orders alter column customer_id drop not null;
alter table public.orders drop constraint orders_customer_id_fkey;
alter table public.orders add constraint orders_customer_id_fkey foreign key (customer_id) references public.profiles (id) on delete set null;
alter table public.reservations alter column customer_id drop not null;
alter table public.reservations drop constraint reservations_customer_id_fkey;
alter table public.reservations add constraint reservations_customer_id_fkey foreign key (customer_id) references public.profiles (id) on delete set null;

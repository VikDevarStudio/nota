-- New Supabase projects do not auto-grant table privileges to the API roles, so grant explicitly.
-- RLS policies (init migration) still decide which rows each role sees.

grant usage on schema public to anon, authenticated, service_role;

-- service_role: server-side jobs (seed, payment webhooks). Bypasses RLS.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- anon: public catalogue only.
grant select on public.restaurants, public.categories, public.menu_items, public.tables, public.payment_settings to anon;

-- authenticated: reads everything RLS allows; writes only where intended.
grant select on all tables in schema public to authenticated;
grant insert on public.restaurants to authenticated;
grant insert, update, delete on public.categories, public.menu_items, public.tables, public.payment_settings to authenticated;
-- Column-level grants from the init migration stay in place:
--   profiles(full_name, phone), restaurants(name, slug, address, cuisine, photo_url, is_open, opening_hours, setup_step),
--   orders(status, cancel_reason), reservations insert(restaurant_id, customer_id, date, time, party_size, note) + update(status, table_id),
--   notifications(read).

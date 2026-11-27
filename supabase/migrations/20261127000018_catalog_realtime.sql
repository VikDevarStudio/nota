-- Live catalogue: open/closed, HABIS and table changes reach browsing customers without a refresh (public-read tables).
alter publication supabase_realtime add table public.restaurants, public.menu_items, public.tables;

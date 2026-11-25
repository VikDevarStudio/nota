-- Security advisor 0028/0029: trigger functions must not be callable through /rest/v1/rpc.
-- Trigger execution does not check EXECUTE, so revoking is safe.
revoke execute on function public.assign_order_code() from public, anon, authenticated;
revoke execute on function public.assign_reservation_code() from public, anon, authenticated;
revoke execute on function public.guard_order_update() from public, anon, authenticated;
revoke execute on function public.guard_reservation_update() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.notify_order_change() from public, anon, authenticated;
revoke execute on function public.notify_payment_change() from public, anon, authenticated;
revoke execute on function public.notify_reservation_change() from public, anon, authenticated;

-- RLS helpers: used inside authenticated policies only (they return booleans about the caller).
revoke execute on function public.is_restaurant_owner(uuid) from public, anon;
revoke execute on function public.current_role_is_owner() from public, anon;
grant execute on function public.is_restaurant_owner(uuid) to authenticated;
grant execute on function public.current_role_is_owner() to authenticated;
-- create_order stays executable by authenticated on purpose (FR-08; validates everything server-side).

-- A paid order cannot be cancelled by the customer (refund must go through the restaurant).
-- Re-declares guard_order_update with one extra rule; everything else is unchanged.
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); is_owner boolean; ok boolean := false;
begin
  if actor is null or new.status = old.status then
    null;
  else
    is_owner := public.is_restaurant_owner(old.restaurant_id);
    if is_owner then
      ok := (old.status::text || '>' || new.status::text) in (
        'baru>diproses', 'diproses>siap', 'siap>selesai', 'baru>dibatalkan', 'diproses>dibatalkan');
    elsif actor = old.customer_id then
      ok := (old.status = 'baru' and new.status = 'dibatalkan')
        and not exists (select 1 from public.payments p where p.order_id = old.id and p.status = 'lunas');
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
revoke execute on function public.guard_order_update() from public, anon, authenticated;

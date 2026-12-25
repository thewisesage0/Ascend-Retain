-- Guest and AI chat orders show up for whoever proves they own the email on the order.
-- The address is left out of those, in case the wrong email was typed.
create or replace function public.my_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.o order by x.created_at desc), '[]') from (
    select o.created_at, jsonb_build_object('reference', o.reference, 'created_at', o.created_at, 'status', o.status, 'demo', o.demo,
      'channel', o.channel, 'items', o.items, 'delivery', o.delivery, 'total', o.total,
      'address', case when o.user_id is not null then o.address end) as o
    from public.orders o
    where (o.user_id = (select auth.uid())
        or (o.user_id is null and lower(o.email) = (select lower(u.email) from auth.users u where u.id = (select auth.uid()) and u.email_confirmed_at is not null)))
      and (o.demo or o.status <> 'pending')
    order by o.created_at desc limit 50) x;
$$;

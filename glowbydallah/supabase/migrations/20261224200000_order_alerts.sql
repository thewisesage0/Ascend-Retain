-- Email alerts for paid orders. Everyone on the admin list gets them.
alter table public.orders add column alerted_at timestamptz;

-- Server only: a paid order that nobody has been told about yet, and who to tell.
create function public.order_to_alert(p_reference text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('order', to_jsonb(o), 'to', (select jsonb_agg(a.email order by a.email) from private.admins a))
  from public.orders o
  where o.reference = p_reference and o.paid_at is not null and o.alerted_at is null and not o.demo;
$$;
revoke all on function public.order_to_alert(text) from public, anon, authenticated;
grant execute on function public.order_to_alert(text) to service_role;

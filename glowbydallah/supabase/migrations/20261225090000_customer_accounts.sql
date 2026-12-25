-- Optional customer accounts: saved details, a bag that follows the shopper, and their own orders.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  phone text not null default '' check (char_length(phone) <= 20),
  address text not null default '' check (char_length(address) <= 240),
  bag jsonb not null default '[]' check (jsonb_typeof(bag) = 'array' and octet_length(bag::text) <= 8000)
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
create policy "people see their own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "people create their own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "people edit their own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Filled in from the caller's login when place_order runs. Guests leave it empty.
alter table public.orders add column user_id uuid default auth.uid() references auth.users (id) on delete set null;
create index orders_user_id on public.orders (user_id, created_at desc) where user_id is not null;

-- A shopper's own orders, without the shop's private notes.
create function public.my_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.o order by x.created_at desc), '[]') from (
    select o.created_at, jsonb_build_object('reference', o.reference, 'created_at', o.created_at, 'status', o.status, 'demo', o.demo,
      'items', o.items, 'delivery', o.delivery, 'total', o.total, 'address', o.address) as o
    from public.orders o
    where o.user_id = (select auth.uid()) and (o.demo or o.status <> 'pending')
    order by o.created_at desc limit 50) x;
$$;
revoke all on function public.my_orders() from public, anon;
grant execute on function public.my_orders() to authenticated;

-- Removes the login and saved details. Past orders stay with the shop, no longer linked to the person.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$ delete from auth.users where id = (select auth.uid()); $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Limits on login emails, so nobody can flood an inbox or use up the daily email allowance that order alerts share.
create table private.login_codes (email text not null, visitor text not null, sent_at timestamptz not null default now());
create index login_codes_sent_at on private.login_codes (sent_at);
alter table private.login_codes enable row level security;

create function public.may_send_code(p_email text, p_visitor text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(p_email));
begin
  perform pg_advisory_xact_lock(hashtext('login_codes'));
  delete from private.login_codes where sent_at < now() - interval '1 day';
  if exists (select 1 from private.login_codes where email = v_email and sent_at > now() - interval '45 seconds') then return 'wait'; end if;
  if (select count(*) from private.login_codes where email = v_email and sent_at > now() - interval '1 hour') >= 5
    or (select count(*) from private.login_codes where visitor = p_visitor and sent_at > now() - interval '1 hour') >= 10
    or (select count(*) from private.login_codes) >= 60 then return 'limit'; end if;
  insert into private.login_codes (email, visitor) values (v_email, p_visitor);
  -- Someone else may have registered this address with a password of their own. It must not survive the real owner's first login.
  update auth.users set encrypted_password = '' where lower(email) = v_email and email_confirmed_at is null;
  return 'ok';
end $$;
revoke all on function public.may_send_code(text, text) from public, anon, authenticated;
grant execute on function public.may_send_code(text, text) to service_role;

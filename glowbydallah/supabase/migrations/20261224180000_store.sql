-- GlowbyDallah store: products, settings, orders, and who may manage them.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table private.admins (email text primary key check (email = lower(email)));

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create table public.products (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  word text not null check (char_length(word) between 1 and 8),
  name text not null check (char_length(name) between 1 and 60),
  kind text not null default '' check (char_length(kind) <= 60),
  size text not null default '' check (char_length(size) <= 30),
  price integer not null check (price between 1 and 10000000),
  line text not null default '' check (char_length(line) <= 80),
  about text not null default '' check (char_length(about) <= 400),
  how text not null default '' check (char_length(how) <= 400),
  ingredients text[] not null default '{}',
  good_for text[] not null default '{}',
  image text not null,
  world text[] not null default '{#ffffff,#ffe6ee,#ffb6cd}' check (array_length(world, 1) = 3),
  stock integer not null default 0 check (stock between 0 and 100000),
  active boolean not null default true,
  in_hero boolean not null default true,
  sort integer not null default 100
);

create table public.settings (
  id boolean primary key default true check (id),
  delivery_fee integer not null default 3500 check (delivery_fee >= 0),
  free_delivery_from integer not null default 60000 check (free_delivery_from >= 0)
);

create table public.orders (
  reference text primary key,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled')),
  demo boolean not null default false,
  channel text not null check (channel in ('website', 'ai-chat')),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 120),
  phone text not null check (char_length(phone) between 7 and 20),
  address text not null check (char_length(address) between 8 and 240),
  items jsonb not null,
  subtotal integer not null,
  delivery integer not null,
  total integer not null,
  note text not null default '' check (char_length(note) <= 500)
);
create index orders_created_at on public.orders (created_at desc);
create index orders_email_recent on public.orders (lower(email), created_at);

alter table private.admins enable row level security;
alter table public.products enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;

revoke all on public.products, public.settings, public.orders from anon, authenticated;
grant select on public.products, public.settings to anon, authenticated;
grant insert, update on public.products to authenticated;
grant update (delivery_fee, free_delivery_from) on public.settings to authenticated;
grant select on public.orders to authenticated;
grant update (status, note) on public.orders to authenticated;
grant all on public.products, public.settings, public.orders to service_role;

create policy "shoppers see active products" on public.products for select to anon using (active);
create policy "signed in see active, admins see all" on public.products for select to authenticated using (active or (select private.is_admin()));
create policy "admins add products" on public.products for insert to authenticated with check ((select private.is_admin()));
create policy "admins edit products" on public.products for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "everyone sees settings" on public.settings for select to anon, authenticated using (true);
create policy "admins edit settings" on public.settings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins see orders" on public.orders for select to authenticated using ((select private.is_admin()));
create policy "admins update orders" on public.orders for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- Lets the admin page ask "is this person allowed in?"
create function public.am_i_admin() returns boolean language sql stable set search_path = '' as $$ select private.is_admin(); $$;
revoke all on function public.am_i_admin() from public, anon;
grant execute on function public.am_i_admin() to authenticated;

-- Creates an unpaid order. Prices, stock and delivery come from the tables, never from the caller.
create function public.place_order(p_items jsonb, p_customer jsonb, p_channel text, p_demo boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_lines jsonb := '[]'; v_subtotal bigint := 0; v_delivery integer; v_ref text; v_item record; v_p public.products; v_set public.settings;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'The bag is empty.' using errcode = 'GB001';
  end if;
  if (select count(*) from public.orders o where lower(o.email) = lower(trim(p_customer->>'email')) and o.status = 'pending' and o.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Please wait an hour and try again.' using errcode = 'GB001';
  end if;
  for v_item in select i->>'id' as id, sum((i->>'quantity')::integer) as quantity, min((i->>'quantity')::integer) as least from jsonb_array_elements(p_items) i group by 1 loop
    select * into v_p from public.products p where p.id = v_item.id and p.active;
    if not found then raise exception 'One of these products is no longer for sale.' using errcode = 'GB001'; end if;
    if v_item.least is null or v_item.least < 1 or v_item.quantity > 20 then raise exception 'Choose between 1 and 20 of each product.' using errcode = 'GB001'; end if;
    if v_p.stock < 1 then raise exception '% is sold out right now.', v_p.name using errcode = 'GB001'; end if;
    if v_p.stock < v_item.quantity then raise exception 'Only % of % left.', v_p.stock, v_p.name using errcode = 'GB001'; end if;
    v_lines := v_lines || jsonb_build_object('id', v_p.id, 'name', v_p.name, 'quantity', v_item.quantity, 'unitPrice', v_p.price, 'total', v_p.price * v_item.quantity);
    v_subtotal := v_subtotal + v_p.price * v_item.quantity;
  end loop;
  select * into strict v_set from public.settings;
  v_delivery := case when v_subtotal >= v_set.free_delivery_from then 0 else v_set.delivery_fee end;
  v_ref := case when p_demo then 'demo-' else 'glow-' end || left(replace(gen_random_uuid()::text, '-', ''), 24);
  insert into public.orders (reference, demo, channel, name, email, phone, address, items, subtotal, delivery, total)
  values (v_ref, p_demo, p_channel, trim(p_customer->>'name'), lower(trim(p_customer->>'email')), trim(p_customer->>'phone'), trim(p_customer->>'address'), v_lines, v_subtotal, v_delivery, v_subtotal + v_delivery);
  return jsonb_build_object('reference', v_ref, 'lines', v_lines, 'subtotal', v_subtotal, 'delivery', v_delivery, 'total', v_subtotal + v_delivery);
end $$;
revoke all on function public.place_order(jsonb, jsonb, text, boolean) from public;
grant execute on function public.place_order(jsonb, jsonb, text, boolean) to anon, authenticated, service_role;

-- What a shopper may know from an order reference: no names or addresses.
create function public.order_summary(p_reference text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', o.status, 'demo', o.demo, 'total', o.total, 'subtotal', o.subtotal, 'delivery', o.delivery, 'lines', o.items)
  from public.orders o where o.reference = p_reference;
$$;
revoke all on function public.order_summary(text) from public;
grant execute on function public.order_summary(text) to anon, authenticated, service_role;

-- Server only, after Paystack confirms. Safe to call twice: stock drops once.
create function public.confirm_order(p_reference text, p_amount_kobo bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare v_o public.orders; v_l jsonb; v_left integer; v_short text := '';
begin
  select * into v_o from public.orders o where o.reference = p_reference for update;
  if not found or v_o.demo then return 'unknown'; end if;
  if v_o.paid_at is not null then return v_o.status; end if;
  if p_amount_kobo is distinct from v_o.total::bigint * 100 then return 'wrong-amount'; end if;
  for v_l in select l from jsonb_array_elements(v_o.items) l order by l->>'id' loop
    select p.stock into v_left from public.products p where p.id = v_l->>'id' for update;
    if v_left < (v_l->>'quantity')::integer then v_short := v_short || format('Not enough stock for %s. ', v_l->>'name'); end if;
    update public.products p set stock = greatest(0, p.stock - (v_l->>'quantity')::integer) where p.id = v_l->>'id';
  end loop;
  update public.orders o set status = 'paid', paid_at = now(), note = left(v_short || o.note, 500) where o.reference = p_reference;
  return 'paid';
end $$;
revoke all on function public.confirm_order(text, bigint) from public, anon, authenticated;
grant execute on function public.confirm_order(text, bigint) to service_role;

-- Product photos uploaded from the admin page.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 4194304, array['image/webp', 'image/png', 'image/jpeg']);
create policy "admins upload product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (select private.is_admin()));

insert into public.settings default values;
insert into public.products (id, word, name, kind, size, price, line, about, how, ingredients, good_for, image, world, stock, in_hero, sort) values
('dew-drop', 'dewy', 'Dew Drop', 'Hydrating serum', '30 ml', 18500, 'Water-light. Glass-bright.', 'A thin, bouncy serum that sinks in fast and leaves skin looking freshly misted.', 'Press three drops into damp skin, morning and night.', '{Hyaluronic acid,Niacinamide,Rose water}', '{dry,dull,all}', '/img/serum.webp', '{#fffafb,#ffd3e0,#ff9dbc}', 20, true, 10),
('cloud-cream', 'cloud', 'Cloud Cream', 'Daily moisturiser', '50 ml', 21000, 'Soft as a slow morning.', 'A whipped cream that feels like nothing after a minute, and keeps skin soft all day.', 'Warm a small scoop between your fingers, then press it over serum.', '{Ceramides,Squalane,Shea butter}', '{dry,sensitive,all}', '/img/cream.webp', '{#ffd0de,#ff93b3,#f5628f}', 20, true, 20),
('petal-wash', 'petal', 'Petal Wash', 'Gel cleanser', '200 ml', 14000, 'Clean, without the squeak.', 'A soft gel that lifts off sunscreen, oil and city dust without leaving skin tight.', 'Massage onto wet skin for a full minute. Rinse with lukewarm water.', '{Rose extract,Glycerin,Gentle coconut cleansers}', '{oily,breakouts,all}', '/img/pump.webp', '{#fff0f5,#ffb9ce,#ff7ea4}', 20, true, 30),
('silk-balm', 'silk', 'Silk Balm', 'Body balm', '150 ml', 16500, 'For knees, elbows and everything.', 'A rich body balm that melts on contact and leaves a quiet sheen, not a greasy one.', 'Smooth over warm skin straight after your shower.', '{Cocoa butter,Marula oil,Vitamin E}', '{dry,body}', '/img/tube.webp', '{#ffffff,#ffe6ee,#ffb6cd}', 20, true, 40),
('halo-mist', 'halo', 'Halo Mist', 'Face mist', '100 ml', 12500, 'A small reset, any hour.', 'A cloud-fine mist that wakes up tired skin and makes makeup sit softer.', 'Close your eyes, hold it at arm''s length, and spray twice.', '{Aloe vera,Cucumber water,Panthenol}', '{dull,oily,sensitive}', '/img/mist.webp', '{#ffd9ec,#ff9fcb,#ef5fa2}', 20, true, 50),
('full-glow', 'glow', 'The Full Glow', 'All five, in one box', 'Set of 5', 72000, 'The whole shelf, for less.', 'Petal Wash, Halo Mist, Dew Drop, Cloud Cream and Silk Balm, packed together as a gift or a fresh start.', 'Wash, mist, serum, cream. Balm for the body.', '{Everything above}', '{all,gift}', '/img/set.webp', '{#ffffff,#ffd0de,#ff8db0}', 10, false, 60);

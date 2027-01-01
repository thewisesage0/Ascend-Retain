-- Aira's Realm: tables, access rules and helper functions.
--
-- How access works, in plain words:
--   * Everyone can read what is published (books, cast, atlas, free chapters).
--   * A paid chapter's text lives in its own table (chapter_bodies). The database itself
--     refuses to hand it to anyone who has not bought the book, is not a member, or is not her.
--   * Only the author can change content. Readers can only touch their own rows
--     (shelf, wishlist, progress, reviews, chat messages).
--   * Money and unlocking happen in server-only functions that the public key cannot call.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

---------------------------------------------------------------------------
-- Helpers that do not belong in the public API
---------------------------------------------------------------------------
create table if not exists private.author_allowlist (email text primary key);

create or replace function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

---------------------------------------------------------------------------
-- People
---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'reader' check (role in ('reader', 'author')),
  email_updates boolean not null default true,
  notif_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Reader' check (char_length(display_name) between 1 and 40),
  avatar_url text,
  created_at timestamptz not null default now()
);

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nm text;
begin
  nm := left(trim(coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(coalesce(new.email, ''), '@', 1))), 40);
  if nm is null or nm = '' then nm := 'Reader'; end if;
  insert into public.profiles (id, email, role)
  values (new.id, coalesce(new.email, ''),
          case when exists (select 1 from private.author_allowlist a where lower(a.email) = lower(coalesce(new.email, ''))) then 'author' else 'reader' end);
  insert into public.members (id, display_name) values (new.id, nm);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.is_author() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'author');
$$;

---------------------------------------------------------------------------
-- Site settings (one row)
---------------------------------------------------------------------------
create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  site_title text not null default 'Aira''s Realm',
  tagline text not null default 'Stories of women who refuse to kneel.',
  pen_name text not null default 'Nameless',
  bio text,
  photo_url text,
  contact_email text,
  socials jsonb not null default '{}'::jsonb,
  adsense_client text,
  ads_enabled boolean not null default false,
  age_gate boolean not null default true,
  reviews_need_approval boolean not null default false,
  chat_enabled boolean not null default true,
  ai_enabled boolean not null default true,
  allow_guest_ai boolean not null default true,
  membership_enabled boolean not null default true,
  default_currency text not null default 'NGN' check (default_currency in ('NGN', 'USD')),
  download_limit_per_day integer not null default 5 check (download_limit_per_day between 1 and 100),
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1) on conflict do nothing;

---------------------------------------------------------------------------
-- Books, series, chapters
---------------------------------------------------------------------------
create table public.series (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  kind text not null default 'series' check (kind in ('series', 'universe')),
  parent_id uuid references public.series(id) on delete set null,
  tagline text,
  description text,
  cover_url text,
  banner_url text,
  published boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  subtitle text,
  genre text,
  tagline text,
  blurb text,
  cover_url text,
  spine_color text,
  spine_crop jsonb,
  series_id uuid references public.series(id) on delete set null,
  series_order numeric,
  status text not null default 'draft' check (status in ('draft', 'preorder', 'published')),
  access text not null default 'paid' check (access in ('free', 'paid')),
  price_ngn integer check (price_ngn is null or price_ngn >= 0),   -- kobo
  price_usd integer check (price_usd is null or price_usd >= 0),   -- cents
  release_at timestamptz,
  mature boolean not null default false,
  content_warnings text,
  language text not null default 'English',
  tags text[] not null default '{}',
  free_chapters integer not null default 1 check (free_chapters >= 0),
  allow_download boolean not null default true,
  external_links jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  featured boolean not null default false,
  sort integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint paid_books_have_a_price check (access = 'free' or status = 'draft' or price_ngn is not null or price_usd is not null)
);
create index books_series_idx on public.books (series_id, series_order);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  number integer not null check (number > 0),
  title text not null,
  word_count integer not null default 0,
  published boolean not null default false,
  published_at timestamptz,
  early_access_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, number)
);

create table public.chapter_bodies (
  chapter_id uuid primary key references public.chapters(id) on delete cascade,
  body text not null default '',
  fts tsvector generated always as (to_tsvector('english'::regconfig, body)) stored,
  updated_at timestamptz not null default now()
);
create index chapter_bodies_fts_idx on public.chapter_bodies using gin (fts);

create table public.book_files (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  format text not null check (format in ('pdf', 'epub')),
  storage_path text not null,
  original_name text,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  unique (book_id, format)
);

---------------------------------------------------------------------------
-- Selling: bundles, plans, orders, shelf, membership
---------------------------------------------------------------------------
create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  description text,
  cover_url text,
  price_ngn integer check (price_ngn is null or price_ngn >= 0),
  price_usd integer check (price_usd is null or price_usd >= 0),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bundle_books (
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  sort integer not null default 0,
  primary key (bundle_id, book_id)
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  perks text[] not null default '{}',
  interval text not null default 'monthly' check (interval in ('monthly', 'annually')),
  price_ngn integer check (price_ngn is null or price_ngn > 0),
  price_usd integer check (price_usd is null or price_usd > 0),
  paystack_plan_ngn text,
  paystack_plan_usd text,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  kind text not null check (kind in ('book', 'bundle', 'membership')),
  book_id uuid references public.books(id) on delete set null,
  bundle_id uuid references public.bundles(id) on delete set null,
  plan_id uuid references public.plans(id) on delete set null,
  currency text not null check (currency in ('NGN', 'USD')),
  amount integer not null check (amount >= 0),
  is_preorder boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  provider text not null default 'paystack',
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index orders_user_idx on public.orders (user_id, created_at desc);

create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  source text not null check (source in ('purchase', 'free', 'gift', 'preorder', 'bundle')),
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'cancelled', 'past_due', 'expired')),
  paystack_subscription_code text,
  paystack_customer_code text,
  current_period_end timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, plan_id)
);

create or replace function private.owns(p_book uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.entitlements e where e.user_id = (select auth.uid()) and e.book_id = p_book);
$$;

create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = (select auth.uid()) and s.status in ('active', 'cancelled')
      and s.current_period_end > now() - interval '2 days'
  );
$$;

-- May the current reader see the text of this chapter?
create or replace function private.can_read_chapter(p_chapter uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select private.is_author() or (
      c.published and b.status = 'published'
      and (c.early_access_until is null or c.early_access_until <= now() or private.is_member())
      and (b.access = 'free' or c.number <= b.free_chapters or private.owns(b.id))
    )
    from public.chapters c join public.books b on b.id = c.book_id
    where c.id = p_chapter
  ), false);
$$;

---------------------------------------------------------------------------
-- Reader activity
---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references public.members(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text check (title is null or char_length(title) <= 120),
  body text check (body is null or char_length(body) <= 4000),
  status text not null default 'approved' check (status in ('approved', 'pending', 'hidden')),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, user_id)
);

create or replace function private.review_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare need boolean;
begin
  if private.is_author() then return new; end if;
  if tg_op = 'INSERT' then
    select reviews_need_approval into need from public.site_settings where id = 1;
    new.status := case when coalesce(need, false) then 'pending' else 'approved' end;
    new.verified := exists (select 1 from public.entitlements e where e.user_id = new.user_id and e.book_id = new.book_id);
  else
    new.status := old.status; new.verified := old.verified; new.user_id := old.user_id; new.book_id := old.book_id;
  end if;
  return new;
end $$;
create trigger review_rules before insert or update on public.reviews for each row execute function private.review_rules();
create trigger reviews_touch before update on public.reviews for each row execute function private.touch();

create view public.book_ratings with (security_invoker = true) as
  select book_id, round(avg(rating)::numeric, 2) as average, count(*)::integer as count
  from public.reviews where status = 'approved' group by book_id;

create table public.wishlist (
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table public.reading_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  chapter_number integer not null default 1,
  max_chapter_number integer not null default 1,
  position real not null default 0 check (position between 0 and 1),
  finished boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table public.download_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  file_id uuid references public.book_files(id) on delete set null,
  at timestamptz not null default now()
);
create index download_log_user_idx on public.download_log (user_id, at desc);

---------------------------------------------------------------------------
-- The cast, the atlas, the vault
---------------------------------------------------------------------------
create table public.characters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  epithet text,
  role text,
  age text,
  origin text,
  quote text,
  description text,
  personality text,
  traits text[] not null default '{}',
  abilities text,
  image_url text,
  gallery text[] not null default '{}',
  accent_color text,
  series_id uuid references public.series(id) on delete set null,
  first_book_id uuid references public.books(id) on delete set null,
  reveal_book_id uuid references public.books(id) on delete set null,
  reveal_chapter integer check (reveal_chapter is null or reveal_chapter > 0),
  published boolean not null default true,
  sort integer not null default 0,
  fts tsvector generated always as (to_tsvector('english'::regconfig,
    coalesce(name, '') || ' ' || coalesce(epithet, '') || ' ' || coalesce(description, '') || ' ' || coalesce(personality, '') || ' ' || coalesce(abilities, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index characters_fts_idx on public.characters using gin (fts);

create table public.character_books (
  character_id uuid not null references public.characters(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  primary key (character_id, book_id)
);

create table public.character_relations (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.characters(id) on delete cascade,
  to_id uuid not null references public.characters(id) on delete cascade,
  -- 'parent' means from_id is a parent of to_id. 'partner' means married or together.
  kind text not null check (kind in ('parent', 'partner', 'sibling', 'friend', 'ally', 'rival', 'enemy', 'mentor', 'other')),
  label text,
  note text,
  check (from_id <> to_id),
  unique (from_id, to_id, kind)
);

create table public.maps (
  id uuid primary key default gen_random_uuid(),
  series_id uuid references public.series(id) on delete cascade,
  title text not null,
  description text,
  image_url text not null,
  published boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.map_pins (
  id uuid primary key default gen_random_uuid(),
  map_id uuid not null references public.maps(id) on delete cascade,
  x real not null check (x between 0 and 100),
  y real not null check (y between 0 and 100),
  label text not null,
  description text,
  kind text not null default 'place' check (kind in ('place', 'event', 'character', 'battle', 'secret')),
  character_id uuid references public.characters(id) on delete set null,
  reveal_book_id uuid references public.books(id) on delete set null,
  reveal_chapter integer check (reveal_chapter is null or reveal_chapter > 0)
);

create table public.lore_entries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  series_id uuid references public.series(id) on delete set null,
  title text not null,
  category text not null default 'other' check (category in ('history', 'magic', 'places', 'culture', 'politics', 'timeline', 'other')),
  era text,
  body text,
  image_url text,
  reveal_book_id uuid references public.books(id) on delete set null,
  reveal_chapter integer check (reveal_chapter is null or reveal_chapter > 0),
  published boolean not null default true,
  sort integer not null default 0,
  fts tsvector generated always as (to_tsvector('english'::regconfig, coalesce(title, '') || ' ' || coalesce(body, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lore_fts_idx on public.lore_entries using gin (fts);

create table public.vault_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  kind text not null default 'bonus_chapter' check (kind in ('bonus_chapter', 'deleted_scene', 'short_story', 'early_release')),
  summary text,
  cover_url text,
  book_id uuid references public.books(id) on delete set null,
  access text not null default 'members' check (access in ('public', 'members')),
  release_at timestamptz not null default now(),
  published boolean not null default false,
  word_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vault_bodies (
  item_id uuid primary key references public.vault_items(id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now()
);

create or replace function private.can_read_vault(p_item uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select private.is_author() or (v.published and v.release_at <= now() and (v.access = 'public' or private.is_member()))
    from public.vault_items v where v.id = p_item
  ), false);
$$;

-- Spoiler gate: a reader has "reached" a point once their saved progress is past it.
create or replace function private.revealed(p_book uuid, p_chapter integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_book is null or private.is_author() or exists (
    select 1 from public.reading_progress rp
    where rp.user_id = (select auth.uid()) and rp.book_id = p_book
      and (rp.finished or rp.max_chapter_number >= coalesce(p_chapter, 1)));
$$;

---------------------------------------------------------------------------
-- Announcements, newsletter, analytics
---------------------------------------------------------------------------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  url text,
  book_id uuid references public.books(id) on delete set null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text,
  source text,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
create unique index subscribers_email_idx on public.subscribers (lower(email));

create table public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body text not null,
  recipients integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.page_views (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null default 'view' check (kind in ('view', 'read', 'buy_click', 'share', 'signup')),
  path text not null,
  book_slug text,
  referrer text,
  country text,
  city text,
  device text,
  visitor text not null,
  session text,
  duration_s integer not null default 0
);
create index page_views_at_idx on public.page_views (at desc);
create index page_views_path_idx on public.page_views (path);

create table public.ai_usage (
  day date not null default current_date,
  actor text not null,
  count integer not null default 0,
  primary key (day, actor)
);

---------------------------------------------------------------------------
-- The Salon (group chat)
---------------------------------------------------------------------------
create table public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  rules text,
  -- public: anyone may read, signed-in readers may talk. readers: owners of the linked book or series.
  access text not null default 'public' check (access in ('public', 'readers', 'members')),
  book_id uuid references public.books(id) on delete cascade,
  series_id uuid references public.series(id) on delete cascade,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.chat_bans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

create or replace function private.can_enter_room(p_room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case r.access
      when 'public' then true
      when 'members' then private.is_member() or private.is_author()
      else private.is_author() or (
        (select auth.uid()) is not null and (
          (r.book_id is not null and private.owns(r.book_id))
          or (r.series_id is not null and exists (select 1 from public.books b join public.entitlements e on e.book_id = b.id
                                                  where b.series_id = r.series_id and e.user_id = (select auth.uid())))
          or (r.book_id is null and r.series_id is null and exists (select 1 from public.entitlements e where e.user_id = (select auth.uid())))))
    end
    from public.chat_rooms r where r.id = p_room and r.active
  ), false);
$$;

create table public.chat_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references public.members(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  spoiler boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);
create index chat_messages_room_idx on public.chat_messages (room_id, id desc);

create or replace function private.chat_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.is_author() then return new; end if;
  if exists (select 1 from public.chat_bans b where b.user_id = new.user_id) then
    raise exception 'banned' using errcode = 'P0001';
  end if;
  if (select count(*) from public.chat_messages m where m.user_id = new.user_id and m.created_at > now() - interval '1 minute') >= 15 then
    raise exception 'slow_down' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger chat_rules before insert on public.chat_messages for each row execute function private.chat_rules();

create table public.chat_reports (
  id uuid primary key default gen_random_uuid(),
  message_id bigint not null references public.chat_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (message_id, user_id)
);

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end $$;

---------------------------------------------------------------------------
-- updated_at
---------------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['site_settings', 'series', 'books', 'chapters', 'chapter_bodies', 'bundles', 'plans', 'subscriptions',
                            'characters', 'lore_entries', 'vault_items', 'vault_bodies'] loop
    execute format('create trigger %I before update on public.%I for each row execute function private.touch()', t || '_touch', t);
  end loop;
end $$;

---------------------------------------------------------------------------
-- Progress keeps the furthest chapter reached
---------------------------------------------------------------------------
create or replace function private.progress_max() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then new.max_chapter_number := greatest(old.max_chapter_number, new.chapter_number, new.max_chapter_number);
  else new.max_chapter_number := greatest(new.chapter_number, new.max_chapter_number); end if;
  new.updated_at := now();
  return new;
end $$;
create trigger progress_max before insert or update on public.reading_progress for each row execute function private.progress_max();

---------------------------------------------------------------------------
-- Functions the website calls
---------------------------------------------------------------------------

-- A reader adds a free book to their shelf.
create or replace function public.claim_free_book(p_book uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); b public.books;
begin
  if uid is null then raise exception 'sign_in' using errcode = '28000'; end if;
  select * into b from public.books where id = p_book and status in ('published', 'preorder');
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if b.access <> 'free' then raise exception 'not_free' using errcode = 'P0001'; end if;
  insert into public.entitlements (user_id, book_id, source) values (uid, p_book, 'free') on conflict (user_id, book_id) do nothing;
end $$;

-- The author hands a book to someone (review copy, gift, prize).
create or replace function public.author_grant_book(p_email text, p_book uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not private.is_author() then raise exception 'not allowed' using errcode = '42501'; end if;
  select id into uid from public.profiles where lower(email) = lower(trim(p_email));
  if uid is null then return 'no_account'; end if;
  insert into public.entitlements (user_id, book_id, source) values (uid, p_book, 'gift') on conflict (user_id, book_id) do nothing;
  return 'ok';
end $$;

-- Save where a reader stopped. Only chapters they are allowed to read count.
create or replace function public.save_progress(p_book uuid, p_chapter uuid, p_position real, p_finished boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); n integer;
begin
  if uid is null then return; end if;
  if not private.can_read_chapter(p_chapter) then return; end if;
  select number into n from public.chapters where id = p_chapter and book_id = p_book;
  if n is null then return; end if;
  insert into public.reading_progress (user_id, book_id, chapter_id, chapter_number, position, finished)
  values (uid, p_book, p_chapter, n, greatest(0, least(1, coalesce(p_position, 0))), coalesce(p_finished, false))
  on conflict (user_id, book_id) do update
    set chapter_id = excluded.chapter_id, chapter_number = excluded.chapter_number, position = excluded.position,
        finished = public.reading_progress.finished or excluded.finished;
end $$;

-- Gives back the private file path for a download, after checking everything.
create or replace function public.request_download(p_file uuid) returns table (storage_path text, original_name text, format text, title text)
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); f public.book_files; b public.books; lim integer; used integer;
begin
  if uid is null then raise exception 'sign_in' using errcode = '28000'; end if;
  select * into f from public.book_files where id = p_file;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  select * into b from public.books where id = f.book_id;
  if not private.is_author() then
    if b.status <> 'published' then raise exception 'not_released' using errcode = 'P0001'; end if;
    if not b.allow_download then raise exception 'downloads_off' using errcode = 'P0001'; end if;
    if not private.owns(b.id) then raise exception 'not_owned' using errcode = '42501'; end if;
    select download_limit_per_day into lim from public.site_settings where id = 1;
    select count(*) into used from public.download_log where user_id = uid and at > now() - interval '1 day';
    if used >= coalesce(lim, 5) then raise exception 'download_limit' using errcode = 'P0001'; end if;
  end if;
  insert into public.download_log (user_id, file_id) values (uid, p_file);
  return query select f.storage_path, f.original_name, f.format, b.title;
end $$;

-- Passages from her own world that can answer a question, without spoilers.
-- Runs as the reader, so the same access rules apply: a chapter only counts once they have opened it.
create or replace function public.ai_context(p_query text, p_limit integer default 8) returns table (source text, title text, snippet text, rank real)
language sql stable set search_path = '' as $$
  with q as (select websearch_to_tsquery('english'::regconfig, left(coalesce(p_query, ''), 300)) as tsq)
  (select 'character'::text, c.name::text, left(concat_ws(E'\n', c.epithet, 'Role: ' || c.role, c.description, 'Personality: ' || c.personality, 'Abilities: ' || c.abilities), 1600), ts_rank(c.fts, q.tsq)
     from public.characters c, q where c.published and c.fts @@ q.tsq and private.revealed(c.reveal_book_id, c.reveal_chapter))
  union all
  (select 'lore'::text, l.title::text, left(coalesce(l.body, ''), 1600), ts_rank(l.fts, q.tsq)
     from public.lore_entries l, q where l.published and l.fts @@ q.tsq and private.revealed(l.reveal_book_id, l.reveal_chapter))
  union all
  (select 'chapter'::text, (b.title || ', chapter ' || c.number || ': ' || c.title)::text,
          ts_headline('english'::regconfig, cb.body, q.tsq, 'MaxFragments=3, MaxWords=45, MinWords=18, ShortWord=3, FragmentDelimiter= [...] '),
          ts_rank(cb.fts, q.tsq)
     from public.chapter_bodies cb
     join public.chapters c on c.id = cb.chapter_id
     join public.books b on b.id = c.book_id, q
    where cb.fts @@ q.tsq and private.can_read_chapter(c.id) and private.revealed(b.id, c.number))
  union all
  (select 'book'::text, b.title::text, left(concat_ws(E'\n', b.tagline, b.blurb), 1200), 0.05::real
     from public.books b where b.status in ('published', 'preorder') and (b.title ilike '%' || left(coalesce(p_query, ''), 80) || '%'))
  order by 4 desc limit greatest(1, least(coalesce(p_limit, 8), 12));
$$;

---------------------------------------------------------------------------
-- Functions only the server may call (the public key cannot)
---------------------------------------------------------------------------

-- Confirms a payment and unlocks what was bought. Safe to call twice.
create or replace function public.fulfil_order(p_reference text, p_amount integer, p_currency text, p_payload jsonb default null) returns text
language plpgsql security definer set search_path = '' as $$
declare o public.orders; pl public.plans; span interval;
begin
  select * into o from public.orders where reference = p_reference for update;
  if not found then return 'unknown'; end if;
  if o.status = 'paid' then return 'already'; end if;
  if o.currency <> upper(p_currency) or (o.kind <> 'membership' and o.amount <> p_amount) or p_amount <= 0 and o.amount > 0 then
    update public.orders set status = 'failed', provider_payload = p_payload where id = o.id;
    return 'mismatch';
  end if;
  update public.orders set status = 'paid', paid_at = now(), provider_payload = p_payload where id = o.id;
  if o.user_id is null then return 'no_user'; end if;
  if o.kind = 'book' then
    insert into public.entitlements (user_id, book_id, source, order_id)
    values (o.user_id, o.book_id, case when o.is_preorder then 'preorder' else 'purchase' end, o.id)
    on conflict (user_id, book_id) do nothing;
  elsif o.kind = 'bundle' then
    insert into public.entitlements (user_id, book_id, source, order_id)
    select o.user_id, bb.book_id, 'bundle', o.id from public.bundle_books bb where bb.bundle_id = o.bundle_id
    on conflict (user_id, book_id) do nothing;
  elsif o.kind = 'membership' then
    select * into pl from public.plans where id = o.plan_id;
    span := case when pl.interval = 'annually' then interval '1 year' else interval '1 month' end;
    insert into public.subscriptions (user_id, plan_id, status, current_period_end)
    values (o.user_id, o.plan_id, 'active', now() + span)
    on conflict (user_id, plan_id) do update set status = 'active', current_period_end = greatest(public.subscriptions.current_period_end, now()) + span;
  end if;
  return 'ok';
end $$;

-- Paystack told us about a subscription (created, renewed, cancelled).
create or replace function public.upsert_subscription(p_email text, p_plan_code text, p_sub_code text, p_customer_code text, p_status text, p_period_end timestamptz) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid; pid uuid;
begin
  select id into uid from public.profiles where lower(email) = lower(trim(p_email));
  select id into pid from public.plans where paystack_plan_ngn = p_plan_code or paystack_plan_usd = p_plan_code;
  if uid is null or pid is null then return 'unknown'; end if;
  insert into public.subscriptions (user_id, plan_id, status, paystack_subscription_code, paystack_customer_code, current_period_end)
  values (uid, pid, p_status, p_sub_code, p_customer_code, coalesce(p_period_end, now() + interval '1 month'))
  on conflict (user_id, plan_id) do update
    set status = excluded.status,
        paystack_subscription_code = coalesce(excluded.paystack_subscription_code, public.subscriptions.paystack_subscription_code),
        paystack_customer_code = coalesce(excluded.paystack_customer_code, public.subscriptions.paystack_customer_code),
        current_period_end = case when excluded.status = 'active' then greatest(excluded.current_period_end, public.subscriptions.current_period_end) else public.subscriptions.current_period_end end;
  return 'ok';
end $$;

-- Counts one use of the AI guide. False means the daily limit is reached.
create or replace function public.bump_ai_usage(p_actor text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into public.ai_usage (day, actor, count) values (current_date, p_actor, 1)
  on conflict (day, actor) do update set count = public.ai_usage.count + 1 returning count into n;
  return n <= p_limit;
end $$;

---------------------------------------------------------------------------
-- The author's numbers
---------------------------------------------------------------------------
create or replace function public.analytics_overview(p_days integer default 30) returns jsonb
language plpgsql stable set search_path = '' as $$
declare since timestamptz := date_trunc('day', now()) - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)) - 1);
begin
  if not private.is_author() then raise exception 'not allowed' using errcode = '42501'; end if;
  return jsonb_build_object(
    'totals', (select jsonb_build_object('views', count(*), 'visitors', count(distinct visitor), 'sessions', count(distinct session),
                                          'avg_seconds', coalesce(round(avg(nullif(duration_s, 0))), 0))
               from public.page_views where at >= since and kind = 'view'),
    'reads', (select count(*) from public.page_views where at >= since and kind = 'read'),
    'buy_clicks', (select count(*) from public.page_views where at >= since and kind = 'buy_click'),
    'shares', (select count(*) from public.page_views where at >= since and kind = 'share'),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'views', coalesce(v.views, 0), 'visitors', coalesce(v.visitors, 0)) order by d), '[]'::jsonb)
              from generate_series(since::date, now()::date, interval '1 day') d
              left join (select (at at time zone 'UTC')::date as day, count(*) as views, count(distinct visitor) as visitors
                         from public.page_views where at >= since and kind = 'view' group by 1) v on v.day = d::date),
    'monthly', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'views', coalesce(v.views, 0), 'visitors', coalesce(v.visitors, 0)) order by m), '[]'::jsonb)
                from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m
                left join (select date_trunc('month', at) as month, count(*) as views, count(distinct visitor) as visitors
                           from public.page_views where kind = 'view' and at >= date_trunc('month', now()) - interval '11 months' group by 1) v on v.month = m),
    'top_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select path, count(*) as views from public.page_views where at >= since and kind = 'view' group by path order by 2 desc limit 10) t),
    'top_books', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
                    select coalesce(b.title, pv.book_slug) as title, pv.book_slug as slug, count(*) as views,
                           count(*) filter (where pv.kind = 'read') as reads, count(*) filter (where pv.kind = 'buy_click') as buy_clicks
                    from public.page_views pv left join public.books b on b.slug = pv.book_slug
                    where pv.at >= since and pv.book_slug is not null group by 1, 2 order by 3 desc limit 8) t),
    'countries', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select country, count(distinct visitor) as visitors from public.page_views where at >= since and kind = 'view' and country is not null group by country order by 2 desc limit 10) t),
    'referrers', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select referrer, count(*) as visits from public.page_views where at >= since and kind = 'view' and referrer is not null group by referrer order by 2 desc limit 8) t),
    'devices', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select device, count(distinct visitor) as visitors from public.page_views where at >= since and kind = 'view' and device is not null group by device order by 2 desc) t)
  );
end $$;

create or replace function public.sales_overview(p_days integer default 30) returns jsonb
language plpgsql stable set search_path = '' as $$
declare since timestamptz := date_trunc('day', now()) - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)) - 1);
begin
  if not private.is_author() then raise exception 'not allowed' using errcode = '42501'; end if;
  return jsonb_build_object(
    'totals', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select currency, count(*) as orders, sum(amount) as revenue from public.orders where status = 'paid' and paid_at >= since group by currency) t),
    'daily', (select coalesce(jsonb_agg(t order by day), '[]'::jsonb) from (select (paid_at at time zone 'UTC')::date as day, currency, sum(amount) as revenue, count(*) as orders from public.orders where status = 'paid' and paid_at >= since group by 1, 2) t),
    'by_book', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select coalesce(b.title, 'Bundle or membership') as title, o.currency, count(*) as orders, sum(o.amount) as revenue from public.orders o left join public.books b on b.id = o.book_id where o.status = 'paid' and o.paid_at >= since group by 1, 2 order by 4 desc limit 10) t),
    'readers', (select count(*) from public.members),
    'new_readers', (select count(*) from public.members where created_at >= since),
    'members', (select count(*) from public.subscriptions where status = 'active' and current_period_end > now()),
    'subscribers', (select count(*) from public.subscribers where status = 'confirmed'),
    'pending_orders', (select count(*) from public.orders where status = 'pending' and created_at >= since)
  );
end $$;

---------------------------------------------------------------------------
-- Who may do what
---------------------------------------------------------------------------
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated;

-- Everyone may read these (the rows themselves are filtered below).
grant select on public.site_settings, public.series, public.books, public.chapters, public.chapter_bodies,
  public.bundles, public.bundle_books, public.plans, public.reviews, public.members, public.characters,
  public.character_books, public.character_relations, public.maps, public.map_pins, public.lore_entries,
  public.vault_items, public.vault_bodies, public.announcements, public.chat_rooms, public.chat_messages,
  public.book_ratings to anon, authenticated;

-- Signed-in readers: their own records.
grant select on public.profiles, public.entitlements, public.orders, public.subscriptions, public.wishlist,
  public.reading_progress, public.chat_bans, public.chat_reports to authenticated;
grant insert, delete on public.wishlist to authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant insert on public.chat_reports to authenticated;
grant insert, update, delete on public.chat_messages to authenticated;
grant update (email_updates, notif_seen_at) on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.members to authenticated;

-- The author's tools (row rules below still demand that the caller is her).
grant select, insert, update, delete on public.series, public.books, public.chapters, public.chapter_bodies, public.book_files,
  public.bundles, public.bundle_books, public.plans, public.characters, public.character_books, public.character_relations,
  public.maps, public.map_pins, public.lore_entries, public.vault_items, public.vault_bodies, public.announcements,
  public.chat_rooms, public.chat_bans, public.subscribers, public.broadcasts to authenticated;
grant select, update on public.site_settings to authenticated;
grant select on public.page_views, public.download_log to authenticated;
grant update on public.orders, public.entitlements to authenticated;
grant delete on public.entitlements to authenticated;

grant execute on function public.claim_free_book(uuid), public.save_progress(uuid, uuid, real, boolean), public.request_download(uuid),
  public.author_grant_book(text, uuid), public.analytics_overview(integer), public.sales_overview(integer) to authenticated;
grant execute on function public.ai_context(text, integer) to anon, authenticated;
grant execute on function public.fulfil_order(text, integer, text, jsonb), public.upsert_subscription(text, text, text, text, text, timestamptz),
  public.bump_ai_usage(text, integer) to service_role;

-- Reading policies ---------------------------------------------------------
create policy "read site settings" on public.site_settings for select to anon, authenticated using (true);
create policy "read published series" on public.series for select to anon, authenticated using (published or (select private.is_author()));
create policy "read live books" on public.books for select to anon, authenticated using (status in ('published', 'preorder') or (select private.is_author()));
create policy "read chapter list" on public.chapters for select to anon, authenticated using (
  (select private.is_author()) or (published and exists (select 1 from public.books b where b.id = book_id and b.status in ('published', 'preorder'))));
create policy "read chapter text you may read" on public.chapter_bodies for select to anon, authenticated using (private.can_read_chapter(chapter_id));
create policy "read published bundles" on public.bundles for select to anon, authenticated using (published or (select private.is_author()));
create policy "read bundle contents" on public.bundle_books for select to anon, authenticated using (
  (select private.is_author()) or exists (select 1 from public.bundles x where x.id = bundle_id and x.published));
create policy "read active plans" on public.plans for select to anon, authenticated using (active or (select private.is_author()));
create policy "read approved reviews" on public.reviews for select to anon, authenticated using (status = 'approved' or user_id = (select auth.uid()) or (select private.is_author()));
create policy "read member names" on public.members for select to anon, authenticated using (true);
create policy "read published cast" on public.characters for select to anon, authenticated using (published or (select private.is_author()));
create policy "read cast appearances" on public.character_books for select to anon, authenticated using (true);
create policy "read relationships" on public.character_relations for select to anon, authenticated using (true);
create policy "read published maps" on public.maps for select to anon, authenticated using (published or (select private.is_author()));
create policy "read map pins" on public.map_pins for select to anon, authenticated using (true);
create policy "read published lore" on public.lore_entries for select to anon, authenticated using (published or (select private.is_author()));
create policy "read vault list" on public.vault_items for select to anon, authenticated using (published or (select private.is_author()));
create policy "read vault text you may read" on public.vault_bodies for select to anon, authenticated using (private.can_read_vault(item_id));
create policy "read announcements" on public.announcements for select to anon, authenticated using (published or (select private.is_author()));
create policy "see rooms you can enter" on public.chat_rooms for select to anon, authenticated using (active and (access = 'public' or private.can_enter_room(id)) or (select private.is_author()));
create policy "read messages in rooms you can enter" on public.chat_messages for select to anon, authenticated using (
  (select private.is_author()) or (not deleted and private.can_enter_room(room_id)));

-- Your own records -----------------------------------------------------------
create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_author()));
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "update own name" on public.members for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own shelf" on public.entitlements for select to authenticated using (user_id = (select auth.uid()) or (select private.is_author()));
create policy "own orders" on public.orders for select to authenticated using (user_id = (select auth.uid()) or (select private.is_author()));
create policy "own membership" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select private.is_author()));
create policy "own wishlist read" on public.wishlist for select to authenticated using (user_id = (select auth.uid()));
create policy "own wishlist add" on public.wishlist for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own wishlist remove" on public.wishlist for delete to authenticated using (user_id = (select auth.uid()));
create policy "own progress" on public.reading_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "write own review" on public.reviews for insert to authenticated with check (user_id = (select auth.uid()));
create policy "edit own review" on public.reviews for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "remove own review" on public.reviews for delete to authenticated using (user_id = (select auth.uid()));
create policy "talk in rooms you can enter" on public.chat_messages for insert to authenticated with check (
  user_id = (select auth.uid()) and private.can_enter_room(room_id) and not exists (select 1 from public.chat_bans b where b.user_id = (select auth.uid())));
create policy "remove own message" on public.chat_messages for delete to authenticated using (user_id = (select auth.uid()));
create policy "report a message" on public.chat_reports for insert to authenticated with check (user_id = (select auth.uid()));
create policy "read own reports" on public.chat_reports for select to authenticated using (user_id = (select auth.uid()) or (select private.is_author()));
create policy "read bans" on public.chat_bans for select to authenticated using (user_id = (select auth.uid()) or (select private.is_author()));

-- The author --------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['series', 'books', 'chapters', 'chapter_bodies', 'book_files', 'bundles', 'bundle_books', 'plans', 'characters',
                            'character_books', 'character_relations', 'maps', 'map_pins', 'lore_entries', 'vault_items', 'vault_bodies',
                            'announcements', 'chat_rooms', 'chat_bans', 'subscribers', 'broadcasts', 'reviews', 'chat_messages', 'chat_reports',
                            'entitlements', 'orders', 'site_settings'] loop
    execute format('create policy %I on public.%I for all to authenticated using ((select private.is_author())) with check ((select private.is_author()))', 'author manages ' || t, t);
  end loop;
end $$;
create policy "author reads views" on public.page_views for select to authenticated using ((select private.is_author()));
create policy "author reads downloads" on public.download_log for select to authenticated using ((select private.is_author()));

-- Files --------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('covers', 'covers', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']),
  ('art', 'art', true, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml']),
  ('ebooks', 'ebooks', false, 104857600, array['application/pdf', 'application/epub+zip'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "anyone can see covers and art" on storage.objects for select to anon, authenticated using (bucket_id in ('covers', 'art'));
create policy "author manages files" on storage.objects for all to authenticated
  using (bucket_id in ('covers', 'art', 'ebooks') and (select private.is_author()))
  with check (bucket_id in ('covers', 'art', 'ebooks') and (select private.is_author()));

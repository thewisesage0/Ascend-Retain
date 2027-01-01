-- Access-rule tests. Each block runs as a real role (anon, authenticated, service_role) against the real policies.
-- A failed assert stops the run.

-- ------------------------------------------------------------------ setup (as the database owner)
insert into private.author_allowlist values ('Author@Test.dev');
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000001', 'author@test.dev', '{"name":"The Author"}'),
  ('a0000000-0000-0000-0000-000000000002', 'a@test.dev', '{}'), ('a0000000-0000-0000-0000-000000000003', 'b@test.dev', '{}'), ('a0000000-0000-0000-0000-000000000004', 'c@test.dev', '{}'), ('a0000000-0000-0000-0000-000000000005', 'd@test.dev', '{}');

do $$ begin
  assert (select role from public.profiles where id = 'a0000000-0000-0000-0000-000000000001') = 'author', 'allow-listed email becomes author';
  assert (select role from public.profiles where id = 'a0000000-0000-0000-0000-000000000002') = 'reader', 'everyone else is a reader';
  assert (select display_name from public.members where id = 'a0000000-0000-0000-0000-000000000001') = 'The Author', 'name comes from signup';
  assert (select display_name from public.members where id = 'a0000000-0000-0000-0000-000000000002') = 'a', 'name falls back to email start';
end $$;

insert into public.books (id, slug, title, status, access, price_ngn, free_chapters) values
  ('f0000000-0000-0000-0000-000000000001', 'free-book', 'Free Book', 'published', 'free', null, 0),
  ('f0000000-0000-0000-0000-000000000002', 'paid-book', 'Paid Book', 'published', 'paid', 500000, 1),
  ('f0000000-0000-0000-0000-000000000003', 'soon-book', 'Soon Book', 'preorder', 'paid', 400000, 1),
  ('f0000000-0000-0000-0000-000000000004', 'draft-book', 'Draft Book', 'draft', 'paid', null, 1);
insert into public.chapters (id, book_id, number, title, published, early_access_until) values
  ('c0000000-0000-0000-0000-000000000011', 'f0000000-0000-0000-0000-000000000001', 1, 'F one', true, null),
  ('c0000000-0000-0000-0000-000000000012', 'f0000000-0000-0000-0000-000000000001', 2, 'F two early', true, now() + interval '7 days'),
  ('c0000000-0000-0000-0000-000000000021', 'f0000000-0000-0000-0000-000000000002', 1, 'P one', true, null),
  ('c0000000-0000-0000-0000-000000000022', 'f0000000-0000-0000-0000-000000000002', 2, 'P two', true, null),
  ('c0000000-0000-0000-0000-000000000023', 'f0000000-0000-0000-0000-000000000002', 3, 'P three early', true, now() + interval '7 days'),
  ('c0000000-0000-0000-0000-000000000024', 'f0000000-0000-0000-0000-000000000002', 4, 'P four hidden', false, null),
  ('c0000000-0000-0000-0000-000000000031', 'f0000000-0000-0000-0000-000000000003', 1, 'Q one', true, null),
  ('c0000000-0000-0000-0000-000000000041', 'f0000000-0000-0000-0000-000000000004', 1, 'D one', true, null);
insert into public.chapter_bodies (chapter_id, body)
select id, 'The silver dragon of ' || title || ' waited on the tower.' from public.chapters;

insert into public.entitlements (user_id, book_id, source) values ('a0000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000002', 'purchase'),
  ('a0000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000003', 'preorder');
insert into public.plans (id, slug, name, interval, price_ngn, paystack_plan_ngn) values ('90000000-0000-0000-0000-000000000001', 'inner-circle', 'Inner Circle', 'monthly', 150000, 'PLN_test');
insert into public.subscriptions (user_id, plan_id, status, current_period_end) values ('a0000000-0000-0000-0000-000000000004', '90000000-0000-0000-0000-000000000001', 'active', now() + interval '20 days');
insert into public.book_files (id, book_id, format, storage_path) values
  ('d0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000002', 'pdf', 'paid/book.pdf'),
  ('d0000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000003', 'pdf', 'soon/book.pdf');

-- ------------------------------------------------------------------ what the public sees
do $$ declare n int; begin
  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  select count(*) into n from public.books; assert n = 3, 'anon sees 3 live books, not the draft, got ' || n;
  select count(*) into n from public.chapters where book_id = 'f0000000-0000-0000-0000-000000000004'; assert n = 0, 'anon cannot list a draft book''s chapters';
  select count(*) into n from public.chapters where book_id = 'f0000000-0000-0000-0000-000000000002'; assert n = 3, 'anon lists 3 published chapters of the paid book (titles only)';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000011'; assert n = 1, 'anyone can read a free book';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000021'; assert n = 1, 'anyone can read the free sample chapter';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000022'; assert n = 0, 'anon cannot read a paid chapter';
  select count(*) into n from public.chapter_bodies; assert n = 2, 'anon can read exactly 2 chapter texts, got ' || n;
  begin perform 1 from public.profiles; assert false, 'anon should not reach profiles'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.orders; assert false, 'anon should not reach orders'; exception when insufficient_privilege then null; end;
  reset role;
end $$;

-- ------------------------------------------------------------------ paid chapters
do $$ declare n int; begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000022'; assert n = 0, 'a reader without the book cannot read chapter 2';
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000022'; assert n = 1, 'the buyer reads chapter 2';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000023'; assert n = 0, 'the buyer cannot read an early-access chapter';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000024'; assert n = 0, 'nobody reads an unpublished chapter';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000031'; assert n = 0, 'a pre-order buyer cannot read before release';
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000004', true); set local role authenticated;
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000012'; assert n = 1, 'a member reads the early-access chapter of a free serial';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000023'; assert n = 0, 'membership alone does not unlock a paid book';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000022'; assert n = 0, 'a member still needs to buy the book';
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true); set local role authenticated;
  select count(*) into n from public.chapter_bodies; assert n = 8, 'the author reads everything, got ' || n;
  reset role;
end $$;

-- ------------------------------------------------------------------ nobody can hand themselves a book or a role
do $$ begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  begin insert into public.entitlements (user_id, book_id, source) values ('a0000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-000000000002', 'gift'); assert false, 'insert should fail';
  exception when insufficient_privilege then null; end;
  begin update public.profiles set role = 'author' where id = 'a0000000-0000-0000-0000-000000000003'; assert false, 'role update should fail';
  exception when insufficient_privilege then null; end;
  begin insert into public.books (slug, title) values ('sneaky', 'Sneaky'); assert false, 'book insert should fail';
  exception when insufficient_privilege then null; end;
  begin update public.books set price_ngn = 1 where id = 'f0000000-0000-0000-0000-000000000002'; assert (select price_ngn from public.books where id = 'f0000000-0000-0000-0000-000000000002') = 500000, 'price unchanged'; end;
  begin perform public.fulfil_order('nope', 1, 'NGN'); assert false, 'fulfil should be blocked';
  exception when insufficient_privilege then null; end;
  begin insert into public.orders (reference, email, kind, currency, amount, status) values ('x', 'b@test.dev', 'book', 'NGN', 1, 'paid'); assert false, 'order insert should fail';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;

-- ------------------------------------------------------------------ free books
do $$ declare n int; begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  perform public.claim_free_book('f0000000-0000-0000-0000-000000000001');
  perform public.claim_free_book('f0000000-0000-0000-0000-000000000001');
  select count(*) into n from public.entitlements; assert n = 1, 'free claim adds one shelf entry, once';
  begin perform public.claim_free_book('f0000000-0000-0000-0000-000000000002'); assert false, 'paid claim should fail';
  exception when raise_exception then assert sqlerrm = 'not_free', 'claiming a paid book says not_free, got ' || sqlerrm; end;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  begin perform public.claim_free_book('f0000000-0000-0000-0000-000000000001'); assert false, 'anon claim should fail';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;

-- ------------------------------------------------------------------ payments unlock things, exactly once
insert into public.bundles (id, slug, title, price_ngn, published) values ('b0000000-0000-0000-0000-000000000001', 'duo', 'Duo', 700000, true);
insert into public.bundle_books (bundle_id, book_id) values ('b0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001'), ('b0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000002');
insert into public.orders (reference, user_id, email, kind, book_id, currency, amount) values ('ref-book', 'a0000000-0000-0000-0000-000000000003', 'b@test.dev', 'book', 'f0000000-0000-0000-0000-000000000002', 'NGN', 500000);
insert into public.orders (reference, user_id, email, kind, bundle_id, currency, amount) values ('ref-bundle', 'a0000000-0000-0000-0000-000000000004', 'c@test.dev', 'bundle', 'b0000000-0000-0000-0000-000000000001', 'NGN', 700000);
insert into public.orders (reference, user_id, email, kind, plan_id, currency, amount) values ('ref-plan', 'a0000000-0000-0000-0000-000000000003', 'b@test.dev', 'membership', '90000000-0000-0000-0000-000000000001', 'NGN', 150000);
insert into public.orders (reference, user_id, email, kind, book_id, currency, amount) values ('ref-cheat', 'a0000000-0000-0000-0000-000000000003', 'b@test.dev', 'book', 'f0000000-0000-0000-0000-000000000003', 'NGN', 400000);

do $$ declare r text; begin
  set local role service_role;
  assert public.fulfil_order('ref-cheat', 100, 'NGN') = 'mismatch', 'a smaller amount is refused';
  assert (select status from public.orders where reference = 'ref-cheat') = 'failed', 'refused order is marked failed';
  assert not exists (select 1 from public.entitlements where user_id = 'a0000000-0000-0000-0000-000000000003' and book_id = 'f0000000-0000-0000-0000-000000000003'), 'nothing unlocked by a short payment';
  assert public.fulfil_order('ref-book', 500000, 'USD') = 'mismatch', 'the wrong currency is refused';
  update public.orders set status = 'pending' where reference = 'ref-book';
  assert public.fulfil_order('ref-book', 500000, 'NGN') = 'ok', 'correct payment is accepted';
  assert public.fulfil_order('ref-book', 500000, 'NGN') = 'already', 'a repeat webhook changes nothing';
  assert (select count(*) from public.entitlements where user_id = 'a0000000-0000-0000-0000-000000000003' and book_id = 'f0000000-0000-0000-0000-000000000002') = 1, 'book unlocked once';
  assert public.fulfil_order('ref-bundle', 700000, 'NGN') = 'ok', 'bundle payment accepted';
  assert (select count(*) from public.entitlements where user_id = 'a0000000-0000-0000-0000-000000000004' and source = 'bundle') = 2, 'bundle unlocks both books';
  assert public.fulfil_order('ref-plan', 150000, 'NGN') = 'ok', 'membership payment accepted';
  assert public.fulfil_order('nope', 1, 'NGN') = 'unknown', 'unknown reference is ignored';
  assert public.upsert_subscription('b@test.dev', 'PLN_test', 'SUB_1', 'CUS_1', 'active', now() + interval '1 month') = 'ok', 'subscription event recorded';
  assert (select paystack_subscription_code from public.subscriptions where user_id = 'a0000000-0000-0000-0000-000000000003') = 'SUB_1', 'subscription code stored';
  reset role;
end $$;

do $$ declare n int; begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000022'; assert n = 1, 'the new buyer now reads chapter 2';
  select count(*) into n from public.chapter_bodies where chapter_id = 'c0000000-0000-0000-0000-000000000023'; assert n = 1, 'and, as a new member, the early chapter';
  select count(*) into n from public.orders; assert n = 3, 'a reader sees only their own 3 orders, got ' || n;
  reset role;
end $$;

-- ------------------------------------------------------------------ reviews
do $$ declare s text; v boolean; begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  insert into public.reviews (book_id, user_id, rating, body, status, verified) values ('f0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 5, 'Loved it', 'hidden', false);
  select status, verified into s, v from public.reviews where user_id = 'a0000000-0000-0000-0000-000000000002';
  assert s = 'approved' and v, 'the server decides status and the verified badge, not the reader';
  update public.reviews set status = 'hidden', verified = false where user_id = 'a0000000-0000-0000-0000-000000000002';
  select status, verified into s, v from public.reviews where user_id = 'a0000000-0000-0000-0000-000000000002';
  assert s = 'approved' and v, 'a reader cannot change their own moderation state';
  reset role;
  update public.site_settings set reviews_need_approval = true;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  insert into public.reviews (book_id, user_id, rating) values ('f0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 1);
  assert (select status from public.reviews where user_id = 'a0000000-0000-0000-0000-000000000003') = 'pending', 'with moderation on, new reviews wait';
  reset role;
  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  assert (select count(*) from public.reviews) = 1, 'the public sees only approved reviews';
  assert (select count from public.book_ratings where book_id = 'f0000000-0000-0000-0000-000000000002') = 1, 'rating counts approved reviews only';
  reset role;
  update public.site_settings set reviews_need_approval = false;
end $$;

-- ------------------------------------------------------------------ progress and spoilers
insert into public.characters (id, slug, name, description, reveal_book_id, reveal_chapter) values
  ('e0000000-0000-0000-0000-000000000001', 'open-hero', 'Open Hero', 'A silver dragon rider.', null, null),
  ('e0000000-0000-0000-0000-000000000002', 'secret-queen', 'Secret Queen', 'The silver dragon queen betrays the king.', 'f0000000-0000-0000-0000-000000000002', 2);
do $$ declare n int; begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  select count(*) into n from public.ai_context('silver dragon') where source = 'character'; assert n = 1, 'before reading, only the spoiler-free character is offered, got ' || n;
  select count(*) into n from public.ai_context('silver dragon') where source = 'chapter'; assert n = 0, 'no chapters are offered before they are opened';
  perform public.save_progress('f0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000021', 0.5);
  select count(*) into n from public.ai_context('silver dragon') where source = 'chapter'; assert n = 1, 'after opening chapter 1, only chapter 1 is offered, got ' || n;
  perform public.save_progress('f0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000023', 0.1);
  assert (select chapter_number from public.reading_progress) = 1, 'progress cannot jump to a chapter the reader may not read';
  perform public.save_progress('f0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000022', 0.9);
  select count(*) into n from public.ai_context('silver dragon') where source = 'character'; assert n = 2, 'reaching chapter 2 reveals the gated character, got ' || n;
  perform public.save_progress('f0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000021', 0.2);
  assert (select max_chapter_number from public.reading_progress) = 2, 'furthest chapter is remembered after going back';
  assert (select chapter_number from public.reading_progress) = 1, 'the current chapter follows the reader';
  reset role;
  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  select count(*) into n from public.ai_context('silver dragon'); assert n = 1, 'a guest gets only the spoiler-free character, got ' || n;
  reset role;
end $$;

-- ------------------------------------------------------------------ downloads
do $$ declare n int; begin
  update public.site_settings set download_limit_per_day = 2;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  select count(*) into n from public.request_download('d0000000-0000-0000-0000-000000000001'); assert n = 1, 'the buyer gets the file path';
  begin perform public.request_download('d0000000-0000-0000-0000-000000000002'); assert false, 'pre-order download should fail';
  exception when raise_exception then assert sqlerrm = 'not_released', 'pre-order file is held back, got ' || sqlerrm; end;
  perform public.request_download('d0000000-0000-0000-0000-000000000001');
  begin perform public.request_download('d0000000-0000-0000-0000-000000000001'); assert false, 'third download should fail';
  exception when raise_exception then assert sqlerrm = 'download_limit', 'the daily limit applies, got ' || sqlerrm; end;
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000005', true); set local role authenticated;
  begin perform public.request_download('d0000000-0000-0000-0000-000000000001'); assert false, 'non-owner download should fail';
  exception when insufficient_privilege then null; end;
  begin select count(*) into n from public.book_files; assert n = 0, 'readers cannot list files'; end;
  reset role;
end $$;

-- ------------------------------------------------------------------ the Salon
insert into public.chat_rooms (id, slug, name, access, book_id) values
  ('70000000-0000-0000-0000-000000000001', 'lobby', 'Lobby', 'public', null),
  ('70000000-0000-0000-0000-000000000002', 'paid-book-room', 'Paid book', 'readers', 'f0000000-0000-0000-0000-000000000002'),
  ('70000000-0000-0000-0000-000000000003', 'inner-circle', 'Inner circle', 'members', null);
do $$ declare n int; begin
  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  select count(*) into n from public.chat_rooms; assert n = 1, 'a guest sees only the public room, got ' || n;
  begin insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'hi'); assert false, 'guest post should fail';
  exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'Hello, Salon');
  begin insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'as someone else'); assert false, 'impersonation should fail';
  exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000005', true); set local role authenticated;
  begin insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000005', 'member-only?'); assert false, 'non-member post should fail';
  exception when insufficient_privilege then null; end;
  select count(*) into n from public.chat_rooms; assert n = 1, 'a non-owner non-member sees only the public room, got ' || n;
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 'owners only');
  select count(*) into n from public.chat_rooms; assert n = 2, 'the buyer also sees their book''s room, got ' || n;
  reset role;
  insert into public.chat_bans (user_id, reason) values ('a0000000-0000-0000-0000-000000000003', 'test');
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  begin insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'still here'); assert false, 'banned post should fail';
  exception when raise_exception then assert sqlerrm = 'banned', 'a banned reader is refused, got ' || sqlerrm; end;
  reset role;
  delete from public.chat_bans;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true); set local role authenticated;
  for i in 1..16 loop
    begin insert into public.chat_messages (room_id, user_id, body) values ('70000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'spam ' || i);
    exception when raise_exception then assert sqlerrm = 'slow_down' and i > 10, 'spam is slowed down'; exit; end;
  end loop;
  reset role;
end $$;

-- ------------------------------------------------------------------ the author's numbers and tools
insert into public.page_views (path, book_slug, visitor, session, country, device, referrer, duration_s)
values ('/books/paid-book', 'paid-book', 'v1', 's1', 'NG', 'mobile', 'google.com', 40), ('/', null, 'v2', 's2', 'GB', 'desktop', null, 0);
do $$ declare j jsonb; begin
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  begin perform public.analytics_overview(7); assert false, 'reader analytics should fail'; exception when insufficient_privilege then null; end;
  assert (select count(*) from public.page_views) = 0, 'readers cannot read analytics rows';
  assert (select count(*) from public.subscribers) = 0, 'readers cannot read subscribers';
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true); set local role authenticated;
  j := public.analytics_overview(7);
  assert (j #>> '{totals,views}')::int = 2 and (j #>> '{totals,visitors}')::int = 2, 'author sees the totals: ' || j::text;
  assert jsonb_array_length(j -> 'daily') = 7, 'seven days of chart data';
  assert j #>> '{top_books,0,title}' = 'Paid Book', 'top book is named';
  j := public.sales_overview(30);
  assert (j #>> '{totals,0,orders}')::int = 3, 'three paid orders counted: ' || j::text;
  insert into public.books (slug, title) values ('new-one', 'New One');
  assert public.author_grant_book('a@test.dev', (select id from public.books where slug = 'new-one')) = 'ok', 'the author can gift a book';
  assert public.author_grant_book('ghost@test.dev', (select id from public.books where slug = 'new-one')) = 'no_account', 'gift to nobody says so';
  reset role;
end $$;

-- ------------------------------------------------------------------ files
do $$ begin
  insert into storage.objects (bucket_id, name) values ('covers', 'a.webp'), ('ebooks', 'paid/book.pdf');
  perform set_config('request.jwt.claim.sub', '', true); set local role anon;
  assert (select count(*) from storage.objects) = 1, 'anon sees covers but never ebooks';
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true); set local role authenticated;
  begin insert into storage.objects (bucket_id, name) values ('covers', 'mine.webp'); assert false, 'reader upload should fail';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from storage.objects where bucket_id = 'ebooks') = 0, 'a reader cannot list ebooks directly';
  reset role;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true); set local role authenticated;
  insert into storage.objects (bucket_id, name) values ('ebooks', 'new.epub');
  reset role;
end $$;

select 'all database tests passed' as result;

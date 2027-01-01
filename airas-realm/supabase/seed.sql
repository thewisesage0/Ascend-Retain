-- Optional starter data: the four books that already have covers.
-- They start as DRAFTS with no price and no blurb, so nothing invented goes live.
-- In the Writing Desk, open each book, add the blurb and price, then set the status to Published.
insert into public.books (slug, title, genre, cover_url, status, access, sort) values
  ('beg-me-billionaire', 'Beg Me, Billionaire', 'Billionaire romance', '/covers/beg-me-billionaire.webp', 'draft', 'paid', 1),
  ('whispers-of-the-white-serpent', 'Whispers of the White Serpent', 'Fantasy', '/covers/white-serpent.webp', 'draft', 'paid', 2),
  ('ruin-me-captain', 'Ruin Me, Captain', 'Pirate romance', '/covers/ruin-me-captain.webp', 'draft', 'paid', 3),
  ('mine-until-sunrise', 'Mine Until Sunrise', 'Island romance', '/covers/mine-until-sunrise.webp', 'draft', 'paid', 4)
on conflict (slug) do nothing;

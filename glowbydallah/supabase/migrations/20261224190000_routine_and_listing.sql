-- Lets the quiz and the ritual section work with any range of products.
-- 1 cleanse, 2 mist, 3 treat, 4 moisturise, 5 body. Empty means "not part of a routine".
alter table public.products add column routine_step smallint check (routine_step between 1 and 5);
update public.products set routine_step = 1, good_for = '{oily,clear,balanced}' where id = 'petal-wash';
update public.products set routine_step = 2, good_for = '{oily,sensitive,calm}' where id = 'halo-mist';
update public.products set routine_step = 3, good_for = '{dry,glow,clear}' where id = 'dew-drop';
update public.products set routine_step = 4, good_for = '{dry,sensitive,balanced,soft}' where id = 'cloud-cream';
update public.products set routine_step = 5, good_for = '{soft}' where id = 'silk-balm';
update public.products set good_for = '{}' where id = 'full-glow';
alter table public.products add constraint products_good_for_check
  check (good_for <@ array['dry','oily','sensitive','balanced','glow','calm','clear','soft']);

-- Hidden from Google until the owner switches it on.
alter table public.settings add column listed boolean not null default false;
grant update (listed) on public.settings to authenticated;

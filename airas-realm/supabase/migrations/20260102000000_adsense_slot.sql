-- The ad unit id AdSense gives her, so the site can show one ad on neutral public pages.
alter table public.site_settings add column if not exists adsense_slot text;

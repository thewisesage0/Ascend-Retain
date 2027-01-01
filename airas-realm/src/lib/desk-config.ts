/**
 * Everything the Writing Desk can edit, described once. The form, the list and the save action all read from here,
 * so adding a field later means adding one line.
 */
export type FieldType = 'text' | 'textarea' | 'md' | 'int' | 'num' | 'money' | 'bool' | 'tags' | 'lines' | 'links' | 'socials' | 'image' | 'gallery' | 'select' | 'ref' | 'datetime' | 'color' | 'multi' | 'email';
export type Field = {
  name: string; label: string; type: FieldType; hint?: string; required?: boolean; half?: boolean;
  options?: [string, string][]; ref?: 'books' | 'series' | 'characters'; bucket?: 'covers' | 'art'; cur?: 'NGN' | 'USD';
  link?: { table: string; fk: string; other: string }; // for 'multi': rows in a link table
};
export type Extra = 'chapters' | 'files' | 'relations' | 'pins';
export type Resource = {
  key: string; table: string; title: string; single: string; blurb: string; titleField: string; order: string; cols: { name: string; label: string; kind?: 'status' | 'bool' | 'date' | 'money' | 'ref' }[];
  fields: Field[]; extras?: Extra[]; body?: { table: string; fk: string; label: string; count?: string }; publicPath?: (row: { slug?: string }) => string; defaults?: Record<string, unknown>;
};

const STATUS: [string, string][] = [['draft', 'Draft (hidden)'], ['preorder', 'Pre-order (visible, not readable yet)'], ['published', 'Published']];
const REVEAL: Field[] = [
  { name: 'reveal_book_id', label: 'Hidden until the reader reaches… (book)', type: 'ref', ref: 'books', half: true, hint: 'Leave empty to show to everyone.' },
  { name: 'reveal_chapter', label: '…chapter number', type: 'int', half: true },
];

export const RESOURCES: Record<string, Resource> = {
  books: {
    key: 'books', table: 'books', title: 'Books', single: 'book', titleField: 'title', order: 'sort.asc,created_at.desc', extras: ['chapters', 'files'], publicPath: (r) => `/books/${r.slug}`,
    blurb: 'Every book you sell or give away. Add the cover, price and chapters here.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'status', label: 'Status', kind: 'status' }, { name: 'access', label: 'Free / paid' }, { name: 'price_ngn', label: 'Price', kind: 'money' }],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text', hint: 'Made from the title if you leave it empty. Lowercase letters, numbers and dashes.', half: true },
      { name: 'subtitle', label: 'Subtitle', type: 'text', half: true },
      { name: 'cover_url', label: 'Cover', type: 'image', bucket: 'covers', hint: 'A tall image works best (2:3).' },
      { name: 'tagline', label: 'One-line hook', type: 'text' },
      { name: 'blurb', label: 'Blurb', type: 'md', hint: 'The back-cover text. Blank lines make new paragraphs.' },
      { name: 'genre', label: 'Genre', type: 'text', half: true, hint: 'For example: Billionaire romance' },
      { name: 'language', label: 'Language', type: 'text', half: true },
      { name: 'status', label: 'Status', type: 'select', options: STATUS, half: true },
      { name: 'access', label: 'Free or paid', type: 'select', options: [['paid', 'Paid'], ['free', 'Free for everyone']], half: true },
      { name: 'price_ngn', label: 'Price in naira (₦)', type: 'money', cur: 'NGN', half: true },
      { name: 'price_usd', label: 'Price in dollars ($)', type: 'money', cur: 'USD', half: true, hint: 'Leave one empty if you sell in one currency only.' },
      { name: 'release_at', label: 'Release date', type: 'datetime', half: true, hint: 'For pre-orders: the day it opens.' },
      { name: 'free_chapters', label: 'Free sample chapters', type: 'int', half: true, hint: 'How many opening chapters anyone can read.' },
      { name: 'series_id', label: 'Series', type: 'ref', ref: 'series', half: true },
      { name: 'series_order', label: 'Number in the series', type: 'num', half: true },
      { name: 'tags', label: 'Tags', type: 'tags', hint: 'Separate with commas.' },
      { name: 'mature', label: 'Adult content (18+)', type: 'bool' },
      { name: 'content_warnings', label: 'Content notes', type: 'text' },
      { name: 'allow_download', label: 'Let readers download PDF/EPUB', type: 'bool' },
      { name: 'featured', label: 'Show on the home page', type: 'bool' },
      { name: 'external_links', label: 'Also available at', type: 'links', hint: 'One per line: Name | https://link' },
      { name: 'spine_color', label: 'Spine colour (3D hero)', type: 'color', half: true },
      { name: 'sort', label: 'Order on the shelf', type: 'int', half: true },
      { name: 'seo_title', label: 'Google title (optional)', type: 'text' },
      { name: 'seo_description', label: 'Google description (optional)', type: 'textarea' },
    ],
    defaults: { status: 'draft', access: 'paid', language: 'English', free_chapters: 1, allow_download: true },
  },
  series: {
    key: 'series', table: 'series', title: 'Series & universes', single: 'series', titleField: 'title', order: 'sort.asc,title.asc', publicPath: (r) => `/worlds/${r.slug}`,
    blurb: 'Group books into a series, or link several series into one universe. Its page shows the maps, family trees and world notes.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'kind', label: 'Kind' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true },
      { name: 'kind', label: 'Kind', type: 'select', options: [['series', 'Series'], ['universe', 'Universe (holds other series)']], half: true },
      { name: 'parent_id', label: 'Part of universe', type: 'ref', ref: 'series', half: true }, { name: 'tagline', label: 'Tagline', type: 'text', half: true },
      { name: 'description', label: 'About this world', type: 'md' }, { name: 'cover_url', label: 'Cover', type: 'image', bucket: 'covers', half: true }, { name: 'banner_url', label: 'Wide banner', type: 'image', bucket: 'art', half: true },
      { name: 'published', label: 'Show on the site', type: 'bool' }, { name: 'sort', label: 'Order', type: 'int', half: true },
    ],
    defaults: { kind: 'series', published: true },
  },
  characters: {
    key: 'characters', table: 'characters', title: 'Characters', single: 'character', titleField: 'name', order: 'sort.asc,name.asc', extras: ['relations'], publicPath: (r) => `/cast/${r.slug}`,
    blurb: 'Portraits, personalities, powers and who they love or fight. Hide a character until readers reach the right chapter.',
    cols: [{ name: 'name', label: 'Name' }, { name: 'role', label: 'Role' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true },
      { name: 'epithet', label: 'Title or nickname', type: 'text', half: true, hint: 'For example: The Serpent Queen' }, { name: 'role', label: 'Role', type: 'text', half: true, hint: 'Heroine, villain, rival…' },
      { name: 'image_url', label: 'Portrait', type: 'image', bucket: 'art' }, { name: 'gallery', label: 'More art', type: 'gallery', bucket: 'art' },
      { name: 'quote', label: 'Signature quote', type: 'text' }, { name: 'age', label: 'Age', type: 'text', half: true }, { name: 'origin', label: 'From', type: 'text', half: true },
      { name: 'description', label: 'Who they are', type: 'md' }, { name: 'personality', label: 'Personality', type: 'md' }, { name: 'abilities', label: 'Abilities & powers', type: 'md' },
      { name: 'traits', label: 'Traits', type: 'tags', hint: 'Short words, separated by commas.' }, { name: 'accent_color', label: 'Their colour', type: 'color', half: true },
      { name: 'series_id', label: 'Series', type: 'ref', ref: 'series', half: true }, { name: 'first_book_id', label: 'First appears in', type: 'ref', ref: 'books', half: true },
      { name: 'appears', label: 'Appears in these books', type: 'multi', ref: 'books', link: { table: 'character_books', fk: 'character_id', other: 'book_id' } },
      ...REVEAL, { name: 'published', label: 'Show on the site', type: 'bool' }, { name: 'sort', label: 'Order', type: 'int', half: true },
    ],
    defaults: { published: true },
  },
  maps: {
    key: 'maps', table: 'maps', title: 'Maps', single: 'map', titleField: 'title', order: 'sort.asc,created_at.desc', extras: ['pins'],
    blurb: 'Upload a map, then drop pins on the places that matter. Each pin can tell a story.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'image_url', label: 'Map image', type: 'image', bucket: 'art', required: true },
      { name: 'series_id', label: 'Belongs to', type: 'ref', ref: 'series', half: true }, { name: 'sort', label: 'Order', type: 'int', half: true },
      { name: 'description', label: 'About this map', type: 'textarea' }, { name: 'published', label: 'Show on the site', type: 'bool' },
    ],
    defaults: { published: true },
  },
  lore: {
    key: 'lore', table: 'lore_entries', title: 'World notes', single: 'note', titleField: 'title', order: 'sort.asc,title.asc',
    blurb: 'History, magic, places, politics and timelines. Anything that makes the world feel real.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'category', label: 'Kind' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true },
      { name: 'category', label: 'Kind', type: 'select', options: [['history', 'History'], ['magic', 'Magic'], ['places', 'Places'], ['culture', 'Culture'], ['politics', 'Politics'], ['timeline', 'Timeline'], ['other', 'Other']], half: true },
      { name: 'series_id', label: 'Belongs to', type: 'ref', ref: 'series', half: true }, { name: 'era', label: 'Era or date', type: 'text', half: true, hint: 'For a timeline: Year 412' },
      { name: 'body', label: 'The note', type: 'md' }, { name: 'image_url', label: 'Picture', type: 'image', bucket: 'art' },
      ...REVEAL, { name: 'published', label: 'Show on the site', type: 'bool' }, { name: 'sort', label: 'Order', type: 'int', half: true },
    ],
    defaults: { published: true, category: 'other' },
  },
  vault: {
    key: 'vault', table: 'vault_items', title: 'Vault', single: 'vault item', titleField: 'title', order: 'release_at.desc', publicPath: (r) => `/vault/${r.slug}`,
    body: { table: 'vault_bodies', fk: 'item_id', label: 'The text', count: 'word_count' },
    blurb: 'Bonus chapters, deleted scenes, short stories and early releases. Free for all, or for members only.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'kind', label: 'Kind' }, { name: 'access', label: 'Who' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true },
      { name: 'kind', label: 'Kind', type: 'select', options: [['bonus_chapter', 'Bonus chapter'], ['deleted_scene', 'Deleted scene'], ['short_story', 'Short story'], ['early_release', 'Early release']], half: true },
      { name: 'access', label: 'Who can read', type: 'select', options: [['members', 'Members only'], ['public', 'Everyone']], half: true }, { name: 'book_id', label: 'Belongs to book', type: 'ref', ref: 'books', half: true },
      { name: 'summary', label: 'Teaser', type: 'textarea' }, { name: 'cover_url', label: 'Picture', type: 'image', bucket: 'covers' },
      { name: 'release_at', label: 'Opens on', type: 'datetime', half: true, hint: 'Set a future date for a timed release.' }, { name: 'published', label: 'Show on the site', type: 'bool' },
    ],
    defaults: { kind: 'bonus_chapter', access: 'members', published: false },
  },
  bundles: {
    key: 'bundles', table: 'bundles', title: 'Bundles', single: 'bundle', titleField: 'title', order: 'created_at.desc',
    blurb: 'Sell several books together for less than buying them one by one.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'price_ngn', label: 'Price', kind: 'money' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true }, { name: 'cover_url', label: 'Picture', type: 'image', bucket: 'covers' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'price_ngn', label: 'Bundle price in naira (₦)', type: 'money', cur: 'NGN', half: true }, { name: 'price_usd', label: 'Bundle price in dollars ($)', type: 'money', cur: 'USD', half: true },
      { name: 'books', label: 'Books in the bundle', type: 'multi', ref: 'books', link: { table: 'bundle_books', fk: 'bundle_id', other: 'book_id' } }, { name: 'published', label: 'On sale', type: 'bool' },
    ],
    defaults: { published: false },
  },
  plans: {
    key: 'plans', table: 'plans', title: 'Membership plans', single: 'plan', titleField: 'name', order: 'sort.asc',
    blurb: 'What the inner circle costs and what members get.',
    cols: [{ name: 'name', label: 'Name' }, { name: 'interval', label: 'Renews' }, { name: 'price_ngn', label: 'Price', kind: 'money' }, { name: 'active', label: 'On', kind: 'bool' }],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true },
      { name: 'interval', label: 'Renews', type: 'select', options: [['monthly', 'Every month'], ['annually', 'Every year']], half: true }, { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'perks', label: 'What members get', type: 'lines', hint: 'One perk per line.' },
      { name: 'price_ngn', label: 'Price in naira (₦)', type: 'money', cur: 'NGN', half: true }, { name: 'price_usd', label: 'Price in dollars ($)', type: 'money', cur: 'USD', half: true },
      { name: 'paystack_plan_ngn', label: 'Paystack plan code (naira)', type: 'text', half: true, hint: 'From your Paystack dashboard. Starts with PLN_. Optional.' }, { name: 'paystack_plan_usd', label: 'Paystack plan code (dollars)', type: 'text', half: true },
      { name: 'active', label: 'Offer this plan', type: 'bool' }, { name: 'sort', label: 'Order', type: 'int', half: true },
    ],
    defaults: { active: true, interval: 'monthly' },
  },
  rooms: {
    key: 'rooms', table: 'chat_rooms', title: 'Salon rooms', single: 'room', titleField: 'name', order: 'sort.asc', 
    blurb: 'Chat rooms for your readers. Make one for each book, one for members, one for everyone.',
    cols: [{ name: 'name', label: 'Room' }, { name: 'access', label: 'Who can enter' }, { name: 'active', label: 'Open', kind: 'bool' }],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true }, { name: 'slug', label: 'Web address', type: 'text', half: true },
      { name: 'access', label: 'Who can enter', type: 'select', options: [['public', 'Everyone'], ['readers', 'Owners of the book or series'], ['members', 'Members only']], half: true },
      { name: 'description', label: 'Description', type: 'textarea' }, { name: 'rules', label: 'House rules', type: 'textarea' },
      { name: 'book_id', label: 'Linked book', type: 'ref', ref: 'books', half: true }, { name: 'series_id', label: 'Linked series', type: 'ref', ref: 'series', half: true },
      { name: 'active', label: 'Open', type: 'bool' }, { name: 'sort', label: 'Order', type: 'int', half: true },
    ],
    defaults: { access: 'public', active: true },
  },
  announcements: {
    key: 'announcements', table: 'announcements', title: 'Announcements', single: 'announcement', titleField: 'title', order: 'created_at.desc',
    blurb: 'News shown on every reader\'s bookshelf: new chapters, releases, events.',
    cols: [{ name: 'title', label: 'Title' }, { name: 'created_at', label: 'Posted', kind: 'date' }, { name: 'published', label: 'Live', kind: 'bool' }],
    fields: [
      { name: 'title', label: 'Headline', type: 'text', required: true }, { name: 'body', label: 'Message', type: 'textarea' },
      { name: 'url', label: 'Link (optional)', type: 'text', half: true, hint: 'A page on your site, like /books/my-book' }, { name: 'book_id', label: 'About book', type: 'ref', ref: 'books', half: true },
      { name: 'published', label: 'Show it', type: 'bool' },
    ],
    defaults: { published: true },
  },
};

export const SETTINGS_FIELDS: Field[] = [
  { name: 'site_title', label: 'Site name', type: 'text', required: true, half: true }, { name: 'pen_name', label: 'Pen name', type: 'text', required: true, half: true },
  { name: 'tagline', label: 'Tagline', type: 'text' }, { name: 'photo_url', label: 'Your photo', type: 'image', bucket: 'art' }, { name: 'bio', label: 'About you', type: 'md' },
  { name: 'contact_email', label: 'Where messages go', type: 'email', half: true }, { name: 'default_currency', label: 'Main currency', type: 'select', options: [['NGN', 'Naira (₦)'], ['USD', 'Dollars ($)']], half: true },
  { name: 'socials', label: 'Social links', type: 'socials', hint: 'One per line: instagram | https://…' },
  { name: 'membership_enabled', label: 'Memberships are open', type: 'bool' }, { name: 'chat_enabled', label: 'The Salon chat is open', type: 'bool' },
  { name: 'ai_enabled', label: '"Ask the Realm" guide is on', type: 'bool' }, { name: 'allow_guest_ai', label: 'Let visitors without an account use the guide', type: 'bool' },
  { name: 'age_gate', label: 'Ask readers to confirm they are 18+ on adult books', type: 'bool' }, { name: 'reviews_need_approval', label: 'I approve reviews before they show', type: 'bool' },
  { name: 'download_limit_per_day', label: 'Downloads per reader per day', type: 'int', half: true },
  { name: 'ads_enabled', label: 'Show Google ads on free public pages', type: 'bool' },
  { name: 'adsense_client', label: 'AdSense publisher id', type: 'text', half: true, hint: 'Looks like ca-pub-1234567890123456' }, { name: 'adsense_slot', label: 'AdSense ad unit id', type: 'text', half: true },
];

export const NAV: { group: string; items: { href: string; label: string }[] }[] = [
  { group: 'Write', items: [{ href: '/desk/books', label: 'Books' }, { href: '/desk/series', label: 'Series' }, { href: '/desk/vault', label: 'Vault' }] },
  { group: 'Cast & worlds', items: [{ href: '/desk/characters', label: 'Characters' }, { href: '/desk/maps', label: 'Maps' }, { href: '/desk/lore', label: 'World notes' }] },
  { group: 'Sell', items: [{ href: '/desk/bundles', label: 'Bundles' }, { href: '/desk/plans', label: 'Memberships' }, { href: '/desk/orders', label: 'Orders' }] },
  { group: 'Readers', items: [{ href: '/desk/readers', label: 'Readers' }, { href: '/desk/reviews', label: 'Reviews' }, { href: '/desk/letters', label: 'Letters' }, { href: '/desk/announcements', label: 'Announcements' }, { href: '/desk/rooms', label: 'Salon rooms' }, { href: '/desk/salon', label: 'Salon reports' }] },
  { group: 'Insight', items: [{ href: '/desk/analytics', label: 'Analytics' }, { href: '/desk/settings', label: 'Settings' }] },
];

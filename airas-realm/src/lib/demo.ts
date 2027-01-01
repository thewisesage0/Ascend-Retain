import type { Announcement, Book, Bundle, Chapter, Character, Lore, MapPin, Plan, RealmMap, Relation, Review, Room, Series, Settings, VaultItem } from './types';

/**
 * Sample content shown until a database is connected, so the site is never empty.
 * The four covers are the real ones. Everything else here is clearly marked as a sample
 * and disappears the moment the database is connected.
 */
const day = 86_400_000;
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();

export const demoSettings: Settings = {
  site_title: "Aira's Realm", tagline: 'Stories of women who refuse to kneel.', pen_name: 'Nameless',
  bio: 'This is where the author introduces herself. Write your own story in the Writing Desk, under Settings.',
  photo_url: null, contact_email: null, socials: {}, adsense_client: null, ads_enabled: false, age_gate: true, reviews_need_approval: false,
  chat_enabled: true, ai_enabled: true, allow_guest_ai: true, membership_enabled: true, default_currency: 'NGN', download_limit_per_day: 5,
};

const book = (o: Partial<Book> & Pick<Book, 'id' | 'slug' | 'title'>): Book => ({
  subtitle: null, genre: null, tagline: null, blurb: null, cover_url: null, spine_color: '#070506', spine_crop: null, series_id: null, series_order: null,
  status: 'published', access: 'paid', price_ngn: 250000, price_usd: 399, release_at: null, mature: true, content_warnings: null, language: 'English', tags: [],
  free_chapters: 1, allow_download: true, external_links: [], seo_title: null, seo_description: null, featured: false, sort: 0, published_at: iso(-60 * day), created_at: iso(-60 * day), ...o,
});

export const demoSeries: Series[] = [
  { id: 'demo-s1', slug: 'the-realm', title: 'The Realm', kind: 'universe', parent_id: null, tagline: 'Where every story is connected.', description: 'A sample universe. In the Writing Desk you can group your books into series and universes, each with its own cast, maps and lore.', cover_url: null, banner_url: null, published: true, sort: 0 },
];

export const demoBooks: Book[] = [
  book({ id: 'demo-b1', slug: 'beg-me-billionaire', title: 'Beg Me, Billionaire', genre: 'Billionaire romance', tagline: 'She walked in to negotiate. He never expected her to leave with the crown.', cover_url: '/covers/beg-me-billionaire.webp', spine_crop: [0.05, 0.745, 0.915, 0.215], featured: true, sort: 1, series_id: 'demo-s1', series_order: 1,
    blurb: 'This is a sample blurb. Write the real one in the Writing Desk: the hook, the heat, the promise of the book.\n\nReaders see it first, so make it count.', tags: ['romance', 'billionaire', 'enemies to lovers'], content_warnings: 'Mature themes. Readers must be 18 or older.' }),
  book({ id: 'demo-b2', slug: 'whispers-of-the-white-serpent', title: 'Whispers of the White Serpent', genre: 'Fantasy', tagline: 'Some legends wait to be woken.', cover_url: '/covers/white-serpent.webp', spine_color: '#2f66ad', sort: 2, access: 'free', price_ngn: null, price_usd: null, mature: false,
    blurb: 'A sample blurb for a free, serialised fantasy. Free books can be read by anyone, right on the site.', tags: ['fantasy', 'serpents', 'slow burn'], free_chapters: 0 }),
  book({ id: 'demo-b3', slug: 'ruin-me-captain', title: 'Ruin Me, Captain', genre: 'Pirate romance', tagline: 'The sea keeps her secrets. So does he.', cover_url: '/covers/ruin-me-captain.webp', spine_crop: [0.04, 0.69, 0.925, 0.265], sort: 3, status: 'preorder', release_at: iso(21 * day), published_at: null, price_ngn: 300000, price_usd: 499,
    blurb: 'A sample pre-order. Readers can buy it before release, and it unlocks on the day.', tags: ['romance', 'pirates', 'high seas'] }),
  book({ id: 'demo-b4', slug: 'mine-until-sunrise', title: 'Mine Until Sunrise', genre: 'Island romance', tagline: 'Tell me to stop. I dare you.', cover_url: '/covers/mine-until-sunrise.webp', spine_crop: [0.05, 0.655, 0.905, 0.285], sort: 4,
    blurb: 'A sample blurb. The cover promises heat; your words deliver it.', tags: ['romance', 'island', 'forbidden'] }),
];

export const demoChapters: Chapter[] = [
  { id: 'demo-c1', book_id: 'demo-b2', number: 1, title: 'A sample beginning', word_count: 180, published: true, published_at: iso(-30 * day), early_access_until: null },
  { id: 'demo-c2', book_id: 'demo-b2', number: 2, title: 'A sample second chapter', word_count: 180, published: true, published_at: iso(-20 * day), early_access_until: null },
  { id: 'demo-c3', book_id: 'demo-b2', number: 3, title: 'Members read this first', word_count: 180, published: true, published_at: iso(-1 * day), early_access_until: iso(5 * day) },
  { id: 'demo-c4', book_id: 'demo-b1', number: 1, title: 'A free first chapter', word_count: 180, published: true, published_at: iso(-50 * day), early_access_until: null },
  { id: 'demo-c5', book_id: 'demo-b1', number: 2, title: 'Where the paywall begins', word_count: 180, published: true, published_at: iso(-50 * day), early_access_until: null },
];

export const demoBody = (title: string) => `This is sample text, shown so you can see how reading feels on this site. Your own chapters appear here once you add them in the Writing Desk.

*${title}*

Readers can change the size of the letters, switch between paper, sepia and night, and close the book at any moment. The site remembers the exact place they stopped, so they can pick up again tomorrow on any device.

The words sit in a calm column with room to breathe. Long scenes feel easy on the eyes, and the page never shouts.

---

A line above marks a scene break. Below it, the story carries on. Italics, **bold text** and quiet emphasis all work, and so do quotes:

> "A good chapter ends a little before the reader is ready."

When the chapter is done, the next one is one tap away.`;

export const demoCharacters: Character[] = [
  { id: 'demo-ch1', slug: 'the-billionaire', name: 'The Billionaire', epithet: 'A sample character', role: 'Love interest', age: '34', origin: 'The city', quote: 'Everyone has a price. Hers is a mystery.', traits: ['Controlled', 'Generous in secret', 'Used to winning'],
    description: 'A sample profile. Each character gets a portrait, a description, a personality, abilities and relationships, all written in the Writing Desk.', personality: 'Sample personality text. What does this person want, fear and hide?', abilities: 'Sample abilities: power, talent, secrets.', image_url: null, gallery: [], accent_color: '#5a17ff', series_id: 'demo-s1', first_book_id: 'demo-b1', reveal_book_id: null, reveal_chapter: null, published: true, sort: 1 },
  { id: 'demo-ch2', slug: 'the-captain', name: 'The Captain', epithet: 'A sample character', role: 'Love interest', age: '36', origin: 'The high seas', quote: 'The sea is honest. People are not.', traits: ['Fearless', 'Loyal', 'Haunted'],
    description: 'Another sample profile. Characters can be linked to the books they appear in.', personality: 'Sample personality text.', abilities: 'Sample abilities.', image_url: null, gallery: [], accent_color: '#12052e', series_id: 'demo-s1', first_book_id: 'demo-b3', reveal_book_id: null, reveal_chapter: null, published: true, sort: 2 },
  { id: 'demo-ch3', slug: 'the-serpent-queen', name: 'The Serpent Queen', epithet: 'A sample character', role: 'Mystery', age: 'Older than the city', origin: 'Beneath the white mountain', quote: 'Listen. It is whispering.', traits: ['Ancient', 'Patient', 'Unknowable'],
    description: 'This profile is hidden until a reader reaches chapter 3 of the book. Spoiler-safe profiles are one setting away.', personality: 'Sample personality text.', abilities: 'Sample abilities.', image_url: null, gallery: [], accent_color: '#2f66ad', series_id: 'demo-s1', first_book_id: 'demo-b2', reveal_book_id: 'demo-b2', reveal_chapter: 3, published: true, sort: 3 },
];
export const demoCharacterBooks: { character_id: string; book_id: string }[] = [
  { character_id: 'demo-ch1', book_id: 'demo-b1' }, { character_id: 'demo-ch2', book_id: 'demo-b3' }, { character_id: 'demo-ch3', book_id: 'demo-b2' },
];
export const demoRelations: Relation[] = [
  { id: 'demo-r1', from_id: 'demo-ch1', to_id: 'demo-ch2', kind: 'rival', label: 'Old rivals', note: null },
  { id: 'demo-r2', from_id: 'demo-ch3', to_id: 'demo-ch2', kind: 'mentor', label: 'Watched over', note: null },
];

export const demoMaps: RealmMap[] = [{ id: 'demo-m1', series_id: 'demo-s1', title: 'The Known Realm', description: 'A sample map. Upload your own and drop pins on the places that matter.', image_url: '/demo/realm-map.svg', published: true, sort: 1 }];
export const demoPins: MapPin[] = [
  { id: 'demo-p1', map_id: 'demo-m1', x: 30, y: 40, label: 'The Capital', description: 'A sample place. Click a pin to read about it.', kind: 'place', character_id: null, reveal_book_id: null, reveal_chapter: null },
  { id: 'demo-p2', map_id: 'demo-m1', x: 86, y: 73, label: 'Serpent Bay', description: 'Another sample pin, linked to a character.', kind: 'character', character_id: 'demo-ch3', reveal_book_id: null, reveal_chapter: null },
  { id: 'demo-p3', map_id: 'demo-m1', x: 72, y: 28, label: 'The Broken Coast', description: 'A sample event: something happened here.', kind: 'event', character_id: null, reveal_book_id: null, reveal_chapter: null },
];

export const demoLore: Lore[] = [
  { id: 'demo-l1', slug: 'the-first-tide', series_id: 'demo-s1', title: 'The First Tide', category: 'history', era: 'Before the kingdoms', body: 'A sample lore entry. Use these for history, magic systems, customs, politics and timelines, so readers can explore your world between books.', image_url: null, reveal_book_id: null, reveal_chapter: null, published: true, sort: 1 },
  { id: 'demo-l2', slug: 'how-magic-costs', series_id: 'demo-s1', title: 'What magic costs', category: 'magic', era: null, body: 'Another sample entry. Entries can be hidden until a reader reaches a chapter, so they never meet a spoiler by accident.', image_url: null, reveal_book_id: 'demo-b2', reveal_chapter: 3, published: true, sort: 2 },
];

export const demoVault: VaultItem[] = [
  { id: 'demo-v1', slug: 'the-night-before', title: 'The night before', kind: 'bonus_chapter', summary: 'A sample bonus chapter for members.', cover_url: '/covers/beg-me-billionaire.webp', book_id: 'demo-b1', access: 'members', release_at: iso(-10 * day), published: true, word_count: 1800 },
  { id: 'demo-v2', slug: 'scene-we-cut', title: 'The scene we cut', kind: 'deleted_scene', summary: 'A sample deleted scene, free for everyone.', cover_url: '/covers/mine-until-sunrise.webp', book_id: 'demo-b4', access: 'public', release_at: iso(-5 * day), published: true, word_count: 950 },
  { id: 'demo-v3', slug: 'letters-from-the-sea', title: 'Letters from the sea', kind: 'short_story', summary: 'A sample short story, for members.', cover_url: '/covers/ruin-me-captain.webp', book_id: 'demo-b3', access: 'members', release_at: iso(-2 * day), published: true, word_count: 3200 },
  { id: 'demo-v4', slug: 'first-look', title: 'First look: the next book', kind: 'early_release', summary: 'A sample early release, a week before everyone else.', cover_url: '/covers/white-serpent.webp', book_id: 'demo-b2', access: 'members', release_at: iso(-1 * day), published: true, word_count: 2400 },
];

export const demoBundles: Bundle[] = [
  { id: 'demo-bu1', slug: 'the-romance-duo', title: 'The Romance Duo', description: 'A sample bundle: two books together for less.', cover_url: '/covers/beg-me-billionaire.webp', price_ngn: 400000, price_usd: 649, published: true },
];
export const demoBundleBooks: { bundle_id: string; book_id: string }[] = [{ bundle_id: 'demo-bu1', book_id: 'demo-b1' }, { bundle_id: 'demo-bu1', book_id: 'demo-b4' }];

export const demoPlans: Plan[] = [
  { id: 'demo-pl1', slug: 'inner-circle', name: 'The Inner Circle', description: 'Read first. Read more. Be part of the story.', interval: 'monthly', price_ngn: 150000, price_usd: 299, active: true, sort: 1,
    perks: ['Early access to new chapters', 'Bonus chapters, deleted scenes and short stories', 'A private room in the Salon', 'Your name on the reader wall'] },
];

export const demoAnnouncements: Announcement[] = [
  { id: 'demo-a1', title: 'Welcome to the realm', body: 'This is a sample announcement. New books, chapters and news appear here, and readers are notified.', url: null, book_id: null, created_at: iso(-2 * day) },
];

export const demoRooms: Room[] = [
  { id: 'demo-rm1', slug: 'the-lobby', name: 'The Lobby', description: 'Say hello. Talk about anything in the realm.', rules: 'Be kind. Tag spoilers. No spam.', access: 'public', book_id: null, series_id: null, active: true, sort: 1 },
  { id: 'demo-rm2', slug: 'inner-circle', name: 'The Inner Circle', description: 'A private room for members.', rules: 'Be kind. Tag spoilers.', access: 'members', book_id: null, series_id: null, active: true, sort: 2 },
];

export const demoReviews: Review[] = [
  { id: 'demo-rv1', book_id: 'demo-b1', user_id: 'demo-u1', rating: 5, title: 'A sample review', body: 'Reviews from real readers show up here, with a badge when they own the book.', status: 'approved', verified: true, created_at: iso(-3 * day), members: { display_name: 'A reader', avatar_url: null } },
];

import type { Currency } from './format';
export type { Currency };

export type Settings = {
  site_title: string; tagline: string; pen_name: string; bio: string | null; photo_url: string | null; contact_email: string | null;
  socials: Record<string, string>; adsense_client: string | null; adsense_slot?: string | null; ads_enabled: boolean; age_gate: boolean; reviews_need_approval: boolean;
  chat_enabled: boolean; ai_enabled: boolean; allow_guest_ai: boolean; membership_enabled: boolean; default_currency: Currency; download_limit_per_day: number;
};

export type Series = {
  id: string; slug: string; title: string; kind: 'series' | 'universe'; parent_id: string | null; tagline: string | null; description: string | null;
  cover_url: string | null; banner_url: string | null; published: boolean; sort: number;
};

export type Book = {
  id: string; slug: string; title: string; subtitle: string | null; genre: string | null; tagline: string | null; blurb: string | null;
  cover_url: string | null; spine_color: string | null; spine_crop: [number, number, number, number] | null; series_id: string | null; series_order: number | null;
  status: 'draft' | 'preorder' | 'published'; access: 'free' | 'paid'; price_ngn: number | null; price_usd: number | null; release_at: string | null;
  mature: boolean; content_warnings: string | null; language: string; tags: string[]; free_chapters: number; allow_download: boolean;
  external_links: { label: string; url: string }[]; seo_title: string | null; seo_description: string | null; featured: boolean; sort: number;
  published_at: string | null; created_at: string; updated_at?: string;
};
export type Rating = { average: number; count: number };
export type BookCard = Book & { rating: Rating | null };

export type Chapter = {
  id: string; book_id: string; number: number; title: string; word_count: number; published: boolean; published_at: string | null; early_access_until: string | null;
};

export type Character = {
  id: string; slug: string; name: string; epithet: string | null; role: string | null; age: string | null; origin: string | null; quote: string | null;
  description: string | null; personality: string | null; traits: string[]; abilities: string | null; image_url: string | null; gallery: string[];
  accent_color: string | null; series_id: string | null; first_book_id: string | null; reveal_book_id: string | null; reveal_chapter: number | null;
  published: boolean; sort: number;
};
export type RelationKind = 'parent' | 'partner' | 'sibling' | 'friend' | 'ally' | 'rival' | 'enemy' | 'mentor' | 'other';
export type Relation = { id: string; from_id: string; to_id: string; kind: RelationKind; label: string | null; note: string | null };

export type MapPin = {
  id: string; map_id: string; x: number; y: number; label: string; description: string | null;
  kind: 'place' | 'event' | 'character' | 'battle' | 'secret'; character_id: string | null; reveal_book_id: string | null; reveal_chapter: number | null;
};
export type RealmMap = { id: string; series_id: string | null; title: string; description: string | null; image_url: string; published: boolean; sort: number };

export type Lore = {
  id: string; slug: string; series_id: string | null; title: string; category: 'history' | 'magic' | 'places' | 'culture' | 'politics' | 'timeline' | 'other';
  era: string | null; body: string | null; image_url: string | null; reveal_book_id: string | null; reveal_chapter: number | null; published: boolean; sort: number;
};

export type VaultKind = 'bonus_chapter' | 'deleted_scene' | 'short_story' | 'early_release';
export type VaultItem = {
  id: string; slug: string; title: string; kind: VaultKind; summary: string | null; cover_url: string | null; book_id: string | null;
  access: 'public' | 'members'; release_at: string; published: boolean; word_count: number;
};

export type Bundle = { id: string; slug: string; title: string; description: string | null; cover_url: string | null; price_ngn: number | null; price_usd: number | null; published: boolean };
export type Plan = {
  id: string; slug: string; name: string; description: string | null; perks: string[]; interval: 'monthly' | 'annually';
  price_ngn: number | null; price_usd: number | null; active: boolean; sort: number; paystack_plan_ngn?: string | null; paystack_plan_usd?: string | null;
};
export type Announcement = { id: string; title: string; body: string | null; url: string | null; book_id: string | null; created_at: string };
export type Review = {
  id: string; book_id: string; user_id: string; rating: number; title: string | null; body: string | null; status: 'approved' | 'pending' | 'hidden';
  verified: boolean; created_at: string; members?: { display_name: string; avatar_url: string | null } | null;
};
export type Room = { id: string; slug: string; name: string; description: string | null; rules: string | null; access: 'public' | 'readers' | 'members'; book_id: string | null; series_id: string | null; active: boolean; sort: number };
export type Message = { id: number; room_id: string; user_id: string; body: string; spoiler: boolean; deleted: boolean; created_at: string; members?: { display_name: string; avatar_url: string | null } | null };

export type Viewer = { user: { id: string; email: string } | null; isAuthor: boolean; name: string | null; avatar: string | null; emailUpdates: boolean; notifSeenAt: string | null };
export type Shelf = {
  owned: Set<string>; wishlist: Set<string>; progress: import('./reveal').ProgressRow[];
  member: { plan: string; until: string; status: string } | null;
};

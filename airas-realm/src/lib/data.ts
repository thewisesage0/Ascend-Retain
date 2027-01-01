import 'server-only';
import { cache } from 'react';
import { supabaseServer } from './supabase/server';
import { hasSupabase } from './env';
import * as demo from './demo';
import type {
  Announcement, Book, BookCard, Bundle, Chapter, Character, Lore, MapPin, Plan, Rating, RealmMap, Relation, Review, Room, Series, Settings, Shelf, VaultItem, Viewer,
} from './types';

/* Every read goes through the reader's own connection, so the database's rules decide what each person may see.
   With no database connected, the same functions hand back the sample content. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Builder = (q: any) => any;

async function rows<T>(table: string, fallback: T[], build?: Builder, select = '*'): Promise<T[]> {
  const sb = await supabaseServer();
  if (!sb) return fallback;
  let q = sb.from(table).select(select);
  if (build) q = build(q);
  const { data, error } = await q;
  if (error) { console.error(`[data] ${table}: ${error.message}`); return []; }
  return (data ?? []) as T[];
}

async function one<T>(table: string, fallback: T | null, build: Builder, select = '*'): Promise<T | null> {
  const sb = await supabaseServer();
  if (!sb) return fallback;
  const { data, error } = await build(sb.from(table).select(select)).maybeSingle();
  if (error) { console.error(`[data] ${table}: ${error.message}`); return null; }
  return (data ?? null) as T | null;
}

/* ------------------------------------------------------------------ settings and the signed-in reader */

export const getSettings = cache(async (): Promise<Settings> => {
  const row = await one<Settings>('site_settings', demo.demoSettings, (q) => q.eq('id', 1));
  return { ...demo.demoSettings, ...(row ?? {}) };
});

export const getViewer = cache(async (): Promise<Viewer> => {
  const anon: Viewer = { user: null, isAuthor: false, name: null, avatar: null, emailUpdates: true, notifSeenAt: null };
  const sb = await supabaseServer();
  if (!sb) return anon;
  const { data } = await sb.auth.getClaims();
  const id = data?.claims?.sub as string | undefined;
  if (!id) return anon;
  const [p, m] = await Promise.all([
    sb.from('profiles').select('email, role, email_updates, notif_seen_at').eq('id', id).maybeSingle(),
    sb.from('members').select('display_name, avatar_url').eq('id', id).maybeSingle(),
  ]);
  const email = p.data?.email ?? (data?.claims?.email as string | undefined) ?? '';
  return {
    user: { id, email }, isAuthor: p.data?.role === 'author', name: m.data?.display_name ?? null, avatar: m.data?.avatar_url ?? null,
    emailUpdates: p.data?.email_updates ?? true, notifSeenAt: p.data?.notif_seen_at ?? null,
  };
});

/** What this reader owns, wishes for, has started and whether they are a member. */
export const getShelf = cache(async (): Promise<Shelf> => {
  const empty: Shelf = { owned: new Set(), wishlist: new Set(), progress: [], member: null };
  const viewer = await getViewer();
  const sb = await supabaseServer();
  if (!viewer.user || !sb) return empty;
  const [own, wish, prog, sub] = await Promise.all([
    sb.from('entitlements').select('book_id').eq('user_id', viewer.user.id),
    sb.from('wishlist').select('book_id').eq('user_id', viewer.user.id),
    sb.from('reading_progress').select('book_id, chapter_id, chapter_number, max_chapter_number, position, finished').eq('user_id', viewer.user.id),
    sb.from('subscriptions').select('status, current_period_end, plans(name)').eq('user_id', viewer.user.id).in('status', ['active', 'cancelled']).gt('current_period_end', new Date(Date.now() - 2 * 86_400_000).toISOString()).limit(1),
  ]);
  const s = sub.data?.[0] as unknown as { status: string; current_period_end: string; plans: { name: string } | null } | undefined;
  return {
    owned: new Set((own.data ?? []).map((r) => r.book_id as string)), wishlist: new Set((wish.data ?? []).map((r) => r.book_id as string)),
    progress: (prog.data ?? []) as Shelf['progress'], member: s ? { plan: s.plans?.name ?? 'Member', until: s.current_period_end, status: s.status } : null,
  };
});

/* ------------------------------------------------------------------ books */

async function ratings(): Promise<Map<string, Rating>> {
  const list = await rows<{ book_id: string; average: number; count: number }>('book_ratings', [{ book_id: 'demo-b1', average: 4.8, count: 1 }]);
  return new Map(list.map((r) => [r.book_id, { average: Number(r.average), count: r.count }]));
}

const byOrder = (a: Book, b: Book) => a.sort - b.sort || (a.series_order ?? 0) - (b.series_order ?? 0) || +new Date(b.created_at) - +new Date(a.created_at);

/** Books on the public shelves. Drafts never appear here, not even for her; the Writing Desk lists those. */
export const getBooks = cache(async (): Promise<BookCard[]> => {
  const [list, rate] = await Promise.all([rows<Book>('books', demo.demoBooks, (q) => q.neq('status', 'draft')), ratings()]);
  return list.sort(byOrder).map((b) => ({ ...b, rating: rate.get(b.id) ?? null }));
});

export const getBook = cache(async (slug: string): Promise<BookCard | null> => {
  const b = (await getBooks()).find((x) => x.slug === slug);
  return b ?? null;
});

export const getBookById = cache(async (id: string): Promise<BookCard | null> => (await getBooks()).find((x) => x.id === id) ?? null);

export const getChapters = cache(async (bookId: string): Promise<Chapter[]> =>
  rows<Chapter>('chapters', demo.demoChapters.filter((c) => c.book_id === bookId), (q) => q.eq('book_id', bookId).eq('published', true).order('number'),
    'id, book_id, number, title, word_count, published, published_at, early_access_until'));

/** The text of one chapter, or null when this reader is not allowed it (the database refuses, we do not decide). */
export async function getChapterBody(chapterId: string): Promise<string | null> {
  if (!hasSupabase) return demo.demoBody(demo.demoChapters.find((c) => c.id === chapterId)?.title ?? 'Sample chapter');
  const row = await one<{ body: string }>('chapter_bodies', null, (q) => q.eq('chapter_id', chapterId), 'body');
  return row?.body ?? null;
}

export async function getBookFiles(bookId: string): Promise<{ id: string; format: 'pdf' | 'epub'; size_bytes: number | null }[]> {
  return rows('book_files', hasSupabase ? [] : [{ id: 'demo-f1', format: 'pdf', size_bytes: 1_200_000 }, { id: 'demo-f2', format: 'epub', size_bytes: 600_000 }], (q) => q.eq('book_id', bookId), 'id, format, size_bytes');
}

export const getSeries = cache(async (): Promise<Series[]> =>
  (await rows<Series>('series', demo.demoSeries, (q) => q.eq('published', true).order('sort'))));

export async function getSeriesBySlug(slug: string) { return (await getSeries()).find((s) => s.slug === slug) ?? null; }

/* ------------------------------------------------------------------ cast, atlas, lore */

export const getCharacters = cache(async (): Promise<Character[]> =>
  rows<Character>('characters', demo.demoCharacters, (q) => q.eq('published', true).order('sort').order('name')));

export async function getCharacterLinks() {
  const [books, relations] = await Promise.all([
    rows<{ character_id: string; book_id: string }>('character_books', demo.demoCharacterBooks),
    rows<Relation>('character_relations', demo.demoRelations),
  ]);
  return { books, relations };
}

export const getMaps = cache(async (): Promise<RealmMap[]> => rows<RealmMap>('maps', demo.demoMaps, (q) => q.eq('published', true).order('sort')));
export const getPins = cache(async (): Promise<MapPin[]> => rows<MapPin>('map_pins', demo.demoPins));
export const getLore = cache(async (): Promise<Lore[]> => rows<Lore>('lore_entries', demo.demoLore, (q) => q.eq('published', true).order('sort').order('title')));

/* ------------------------------------------------------------------ vault, shop, news, reviews, rooms */

export const getVault = cache(async (): Promise<VaultItem[]> =>
  rows<VaultItem>('vault_items', demo.demoVault, (q) => q.eq('published', true).lte('release_at', new Date().toISOString()).order('release_at', { ascending: false }),
    'id, slug, title, kind, summary, cover_url, book_id, access, release_at, published, word_count'));

export async function getVaultBody(itemId: string): Promise<string | null> {
  if (!hasSupabase) return demo.demoBody(demo.demoVault.find((v) => v.id === itemId)?.title ?? 'Sample');
  return (await one<{ body: string }>('vault_bodies', null, (q) => q.eq('item_id', itemId), 'body'))?.body ?? null;
}

export const getBundles = cache(async (): Promise<(Bundle & { book_ids: string[] })[]> => {
  const [list, links] = await Promise.all([
    rows<Bundle>('bundles', demo.demoBundles, (q) => q.eq('published', true)),
    rows<{ bundle_id: string; book_id: string; sort: number }>('bundle_books', demo.demoBundleBooks.map((b, i) => ({ ...b, sort: i }))),
  ]);
  return list.map((b) => ({ ...b, book_ids: links.filter((l) => l.bundle_id === b.id).sort((a, c) => a.sort - c.sort).map((l) => l.book_id) }));
});

export const getPlans = cache(async (): Promise<Plan[]> =>
  rows<Plan>('plans', demo.demoPlans, (q) => q.eq('active', true).order('sort'), 'id, slug, name, description, perks, interval, price_ngn, price_usd, active, sort'));

export const getAnnouncements = cache(async (limit = 6): Promise<Announcement[]> =>
  rows<Announcement>('announcements', demo.demoAnnouncements, (q) => q.eq('published', true).order('created_at', { ascending: false }).limit(limit), 'id, title, body, url, book_id, created_at'));

export async function getReviews(bookId: string): Promise<Review[]> {
  const list = await rows<Review>('reviews', demo.demoReviews.filter((r) => r.book_id === bookId),
    (q) => q.eq('book_id', bookId).eq('status', 'approved').order('created_at', { ascending: false }).limit(50), '*, members(display_name, avatar_url)');
  return list;
}

export async function getMyReview(bookId: string, userId: string): Promise<Review | null> {
  return one<Review>('reviews', null, (q) => q.eq('book_id', bookId).eq('user_id', userId));
}

export const getRooms = cache(async (): Promise<Room[]> =>
  rows<Room>('chat_rooms', demo.demoRooms, (q) => q.eq('active', true).order('sort')));

/* ------------------------------------------------------------------ small helpers for pages */

/** The chapter a reader should open next: where they stopped, or chapter 1. */
export function resumeChapter(shelf: Shelf, bookId: string): number {
  const p = shelf.progress.find((r) => r.book_id === bookId);
  return p?.chapter_number ?? 1;
}

/** Can this reader open the whole book? Free books yes; paid books only if they own it. */
export const canReadAll = (book: Book, shelf: Shelf, isAuthor: boolean) => isAuthor || book.access === 'free' || shelf.owned.has(book.id);

export const isLive = (b: Book) => b.status === 'published';
export const isPreorder = (b: Book) => b.status === 'preorder';

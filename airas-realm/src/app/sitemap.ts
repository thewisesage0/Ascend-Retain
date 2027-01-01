import type { MetadataRoute } from 'next';
import { getBooks, getCharacters, getSeries, getVault } from '@/lib/data';
import { siteUrl } from '@/lib/env';

export const revalidate = 3600;

/** Every public page Google should know about. Paid chapters and private pages are never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = siteUrl();
  const [books, cast, series, vault] = await Promise.all([getBooks(), getCharacters(), getSeries(), getVault()]);
  const fixed = ['', '/library', '/cast', '/worlds', '/vault', '/membership', '/letters', '/about', '/contact', '/privacy', '/terms'].map((p) => ({ url: `${u}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.6 }));
  return [
    ...fixed,
    ...books.map((b) => ({ url: `${u}/books/${b.slug}`, lastModified: b.updated_at ?? undefined, changeFrequency: 'weekly' as const, priority: 0.9 })),
    ...cast.filter((c) => !c.reveal_book_id).map((c) => ({ url: `${u}/cast/${c.slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...series.map((s) => ({ url: `${u}/worlds/${s.slug}`, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...vault.filter((v) => v.access === 'public').map((v) => ({ url: `${u}/vault/${v.slug}`, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];
}

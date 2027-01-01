import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/desk', '/api/', '/bookshelf', '/account', '/checkout', '/auth/', '/login', '/signup', '/forgot'] }], sitemap: `${siteUrl()}/sitemap.xml`, host: siteUrl() };
}

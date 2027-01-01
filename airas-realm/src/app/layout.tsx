import type { Metadata, Viewport } from 'next';
import './globals.css';
import './hero.css';
import './pages.css';
import { getSettings } from '@/lib/data';
import { siteUrl } from '@/lib/env';
import Track from '@/components/Track';
import { Consent } from '@/components/Consent';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.site_title} · ${s.pen_name}`, template: `%s · ${s.site_title}` },
    description: s.tagline,
    applicationName: s.site_title,
    authors: [{ name: s.pen_name }],
    openGraph: { type: 'website', siteName: s.site_title, title: s.site_title, description: s.tagline, locale: 'en' },
    twitter: { card: 'summary_large_image', title: s.site_title, description: s.tagline },
    alternates: { canonical: '/' },
  };
}
export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
        <Track />
        <Consent client={s.ads_enabled ? s.adsense_client : null} />
      </body>
    </html>
  );
}

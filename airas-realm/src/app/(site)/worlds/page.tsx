import type { Metadata } from 'next';
import Link from 'next/link';
import Img from '@/components/Img';
import { getBooks, getMaps, getSeries } from '@/lib/data';

export const metadata: Metadata = { title: 'The Atlas', description: 'Series, universes, maps and world-building notes from the realm.', alternates: { canonical: '/worlds' } };

export default async function Worlds() {
  const [series, books, maps] = await Promise.all([getSeries(), getBooks(), getMaps()]);
  const mapOf = (id: string) => maps.find((m) => m.series_id === id)?.image_url;
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Chapter Three</b> The atlas</span>
        <h1 className="h1">Worlds, mapped<br />in ink.</h1>
        <p className="lede">Every series has a map, a history and a few secrets. Step inside.</p>
      </header>
      {series.length ? (
        <div className="world-grid">
          {series.map((s) => {
            const n = books.filter((b) => b.series_id === s.id).length;
            return (
              <Link key={s.id} href={`/worlds/${s.slug}`} className="world-card">
                <span className="banner">{s.banner_url || s.cover_url ? <Img src={(s.banner_url || s.cover_url)!} alt="" sizes="(max-width: 800px) 100vw, 560px" /> : mapOf(s.id) ? <span className="map-sheet"><Img src={mapOf(s.id)!} alt="" sizes="(max-width: 800px) 90vw, 900px" /></span> : <b>{s.title.slice(0, 1)}</b>}</span>
                <span className="eyebrow"><b>{s.kind === 'universe' ? 'Universe' : 'Series'}</b>{n > 0 && <span>{n} book{n > 1 ? 's' : ''}</span>}</span>
                <span className="h2" style={{ fontSize: 'clamp(26px,3vw,38px)' }}>{s.title}</span>
                {s.tagline && <span className="muted">{s.tagline}</span>}
              </Link>
            );
          })}
        </div>
      ) : <div className="empty"><p className="h3">No worlds yet.</p><p>Maps and lore appear here once they are added.</p></div>}
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import BookCard from '@/components/BookCard';
import { getBooks, getSeries, getSettings, getShelf } from '@/lib/data';
import { preferredCurrency } from '@/lib/format';

export const metadata: Metadata = { title: 'The Library', description: 'Every book, free and paid, in one place.', alternates: { canonical: '/library' } };

export default async function Library({ searchParams }: { searchParams: Promise<{ q?: string; genre?: string; show?: string }> }) {
  const { q = '', genre = '', show = '' } = await searchParams;
  const [s, all, series, shelf, h] = await Promise.all([getSettings(), getBooks(), getSeries(), getShelf(), headers()]);
  const cur = preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency);
  const genres = [...new Set(all.map((b) => b.genre).filter(Boolean))] as string[];
  const needle = q.trim().toLowerCase();
  const list = all.filter((b) =>
    (!genre || b.genre === genre) && (show !== 'free' || b.access === 'free') && (show !== 'soon' || b.status === 'preorder') &&
    (!needle || `${b.title} ${b.tagline ?? ''} ${b.tags.join(' ')}`.toLowerCase().includes(needle)));
  const href = (o: Record<string, string>) => { const p = new URLSearchParams({ ...(q && { q }), ...(genre && { genre }), ...(show && { show }), ...o }); [...p].forEach(([k, v]) => !v && p.delete(k)); const t = p.toString(); return `/library${t ? `?${t}` : ''}`; };

  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Chapter One</b> The library</span>
        <h1 className="h1">Every book, one shelf.</h1>
        <form className="lib-tools" action="/library">
          <label className="sr" htmlFor="q">Search the library</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Search a title or a tag" />
          {genre && <input type="hidden" name="genre" value={genre} />}
          {show && <input type="hidden" name="show" value={show} />}
          <button className="btn">Search</button>
        </form>
        <div className="tabs" role="group" aria-label="Filter">
          <Link className="tab" href={href({ genre: '', show: '' })} aria-current={!genre && !show}>All</Link>
          <Link className="tab" href={href({ show: 'free' })} aria-current={show === 'free'}>Free</Link>
          <Link className="tab" href={href({ show: 'soon' })} aria-current={show === 'soon'}>Pre-order</Link>
          {genres.map((g) => <Link key={g} className="tab" href={href({ genre: g })} aria-current={genre === g}>{g}</Link>)}
        </div>
      </header>

      {list.length ? <div className="shelf">{list.map((b, i) => <BookCard key={b.id} book={b} cur={cur} owned={shelf.owned.has(b.id)} priority={i < 4} />)}</div>
        : <div className="empty"><p className="h3">Nothing here yet.</p><p>Try another search, or <Link className="linkish" href="/library">see every book</Link>.</p></div>}

      {series.length > 0 && !q && !genre && !show && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow"><b>Also</b> Series &amp; universes</span><h2 className="h2">Follow the thread.</h2></div></div>
          <div className="series-row">{series.map((x) => (
            <Link key={x.id} href={`/worlds/${x.slug}`} className="series-card"><span className="eyebrow">{x.kind}</span><h3 className="h3">{x.title}</h3>{x.tagline && <p className="muted">{x.tagline}</p>}<span className="linkish">Enter →</span></Link>
          ))}</div>
        </section>
      )}
    </div>
  );
}

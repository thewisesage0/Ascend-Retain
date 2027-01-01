import Link from 'next/link';
import { headers } from 'next/headers';
import Hero, { type HeroBook } from '@/components/Hero';
import Bookcase from '@/components/Bookcase';
import { priceLabel } from '@/components/BookCard';
import JsonLd from '@/components/JsonLd';
import Img from '@/components/Img';
import { getBooks, getCharacters, getMaps, getPlans, getSettings, getShelf, getViewer } from '@/lib/data';
import { money, chooseCurrency, priceIn, excerpt, preferredCurrency, shortDate } from '@/lib/format';
import { isRevealed } from '@/lib/reveal';
import { siteUrl } from '@/lib/env';
import type { BookCard } from '@/lib/types';

export const revalidate = 0;

const thumb = (u: string) => (u.startsWith('/covers/') && u.endsWith('.webp') && !u.endsWith('-s.webp') ? u.replace('.webp', '-s.webp') : u);
const callTo = (b: BookCard) => (b.status === 'preorder' ? 'Pre-order this book' : b.access === 'free' ? 'Start reading' : 'Open this book');
const PREFACE = 'This is where the stories live. Read them here. Meet the people in them, walk their maps, and stay up far too late.';

export default async function Home() {
  const [s, books, cast, plans, maps, shelf, viewer, h] = await Promise.all([getSettings(), getBooks(), getCharacters(), getPlans(), getMaps(), getShelf(), getViewer(), headers()]);
  const cur = preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency);
  const pool = [...books].sort((a, b) => Number(b.featured) - Number(a.featured));
  const heroBooks: HeroBook[] = pool.filter((b) => b.cover_url).slice(0, 6).map((b) => ({ slug: b.slug, name: b.title, kind: b.genre ?? 'Novel', cover: b.cover_url!, thumb: thumb(b.cover_url!), spine: b.spine_color, crop: b.spine_crop }));
  const people = cast.filter((c) => isRevealed(shelf.progress, c.reveal_book_id, c.reveal_chapter, viewer.isAuthor)).slice(0, 7);
  const plan = plans[0], planCur = plan ? chooseCurrency(plan, cur) : null;
  const rooms = [
    { href: '/worlds', name: 'The Atlas', note: 'Maps, family trees and the history of each world' },
    { href: '/vault', name: 'The Vault', note: 'Deleted scenes, short stories and early releases' },
    ...(s.chat_enabled ? [{ href: '/salon', name: 'The Salon', note: 'Talk about the books with other readers' }] : []),
    ...(s.ai_enabled ? [{ href: '/ask', name: 'Ask the Realm', note: 'A guide that only knows the chapters you have read' }] : []),
  ];

  return (
    <>
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'WebSite', name: s.site_title, url: siteUrl(), description: s.tagline },
        { '@context': 'https://schema.org', '@type': 'Person', name: s.pen_name, url: siteUrl(), description: excerpt(s.bio, 200), image: s.photo_url ?? undefined, sameAs: Object.values(s.socials || {}).filter(Boolean) },
      ]} />
      {heroBooks.length > 0
        ? <Hero books={heroBooks} penName={s.pen_name} title={s.site_title} tagline={s.tagline} />
        : <section className="wrap page-head"><h1 className="h1">{s.site_title}</h1><p className="lede">{s.tagline}</p></section>}

      <section className="preface wrap" aria-label="Preface">
        <p>{PREFACE.split(' ').map((w, i, a) => <span key={i} style={{ ['--i' as string]: (i / a.length).toFixed(3) }}>{w} </span>)}</p>
      </section>

      <section className="scene" id="library" aria-labelledby="lib-h">
        <div className="wrap scene-head"><h2 className="h2" id="lib-h">Take one down.</h2><Link className="linkish" href="/library">See the whole library</Link></div>
        {books.length ? <Bookcase books={pool.slice(0, 9).map((b) => ({ id: b.id, slug: b.slug, title: b.title, genre: b.genre, line: b.tagline, price: b.status === 'preorder' && b.release_at ? `Out ${shortDate(b.release_at)}` : priceLabel(b, cur), cover: b.cover_url, spine: b.spine_color, cta: shelf.owned.has(b.id) ? 'Open my copy' : callTo(b) }))} />
          : <div className="wrap"><div className="empty"><p className="h3">The shelves are being filled.</p><p>The first books arrive soon.</p></div></div>}
      </section>

      {people.length > 0 && (
        <section className="scene wrap" aria-labelledby="cast-h">
          <div className="scene-head"><h2 className="h2" id="cast-h">The people in these pages</h2><Link className="linkish" href="/cast">Meet everyone</Link></div>
          <ul className="personae">
            {people.map((c) => (
              <li key={c.id}><Link href={`/cast/${c.slug}`} style={{ ['--a' as string]: c.accent_color || '#5a17ff' }}>
                <span className="nm">{c.name}</span><span className="lead" aria-hidden="true" /><span className="rl">{c.role ?? c.epithet}</span>
                <span className="peek" aria-hidden="true">{c.image_url ? <Img src={c.image_url} sizes="240px" /> : <b>{c.name.replace(/^The /, '').slice(0, 1)}</b>}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="beyond" aria-labelledby="beyond-h">
        <div className="wrap beyond-in">
          <div className="beyond-txt">
            <h2 className="h2" id="beyond-h">It doesn&rsquo;t end on the last page.</h2>
            <ul className="annex">{rooms.map((r) => <li key={r.href}><Link href={r.href}><span className="nm">{r.name}</span><span className="nt">{r.note}</span></Link></li>)}</ul>
          </div>
          {maps[0] && <Link href="/worlds" className="sheet" aria-label={`Map: ${maps[0].title}`}><span><Img src={maps[0].image_url} alt={maps[0].title} sizes="(max-width: 900px) 92vw, 640px" /></span></Link>}
        </div>
      </section>

      {s.membership_enabled && plan && (
        <section className="scene wrap" aria-label="Membership">
          <div className="bookplate">
            <p className="ex">Ex libris</p>
            <p className="name" aria-hidden="true">your name here</p>
            <span className="ornament" aria-hidden="true" />
            <h2 className="h3">{plan.name}</h2>
            <ul>{plan.perks.map((p) => <li key={p}>{p}</li>)}</ul>
            {planCur && <p className="price">{money(priceIn(plan, planCur)!, planCur)} <small>a {plan.interval === 'annually' ? 'year' : 'month'}</small></p>}
            <Link className="btn" href="/membership">Put your name in it</Link>
          </div>
        </section>
      )}
    </>
  );
}

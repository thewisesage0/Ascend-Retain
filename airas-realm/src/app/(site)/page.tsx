import Link from 'next/link';
import Hero, { type HeroBook } from '@/components/Hero';
import BookCard, { Cover, priceLabel } from '@/components/BookCard';
import JsonLd from '@/components/JsonLd';
import Img from '@/components/Img';
import { getBooks, getCharacters, getPlans, getSettings, getShelf } from '@/lib/data';
import { money, chooseCurrency, priceIn, excerpt } from '@/lib/format';
import { siteUrl } from '@/lib/env';
import { headers } from 'next/headers';
import { preferredCurrency } from '@/lib/format';

export const revalidate = 0;

const thumb = (u: string) => (u.startsWith('/covers/') && u.endsWith('.webp') && !u.endsWith('-s.webp') ? u.replace('.webp', '-s.webp') : u);

export default async function Home() {
  const [s, books, cast, plans, shelf, h] = await Promise.all([getSettings(), getBooks(), getCharacters(), getPlans(), getShelf(), headers()]);
  const cur = preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency);
  const pool = [...books].sort((a, b) => Number(b.featured) - Number(a.featured));
  const heroBooks: HeroBook[] = pool.filter((b) => b.cover_url).slice(0, 6).map((b) => ({ slug: b.slug, name: b.title, kind: b.genre ?? 'Novel', cover: b.cover_url!, thumb: thumb(b.cover_url!), spine: b.spine_color, crop: b.spine_crop }));
  const lead = pool[0];
  const plan = plans[0];

  return (
    <>
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'WebSite', name: s.site_title, url: siteUrl(), description: s.tagline },
        { '@context': 'https://schema.org', '@type': 'Person', name: s.pen_name, url: siteUrl(), description: excerpt(s.bio, 200), image: s.photo_url ?? undefined, sameAs: Object.values(s.socials || {}).filter(Boolean) },
      ]} />
      {heroBooks.length > 0
        ? <Hero books={heroBooks} penName={s.pen_name} title={s.site_title} tagline={s.tagline} />
        : <section className="wrap" style={{ paddingBlock: '18vh 8vh' }}><h1 className="h1">{s.site_title}</h1><p className="lede" style={{ marginTop: 20 }}>{s.tagline}</p></section>}

      <section className="manifesto wrap">
        <span className="eyebrow"><b>¶</b> A word before you begin</span>
        <p style={{ marginTop: 24 }}>{s.tagline.replace(/\.$/, '')}. <em>Step inside.</em></p>
        <div className="sig"><span className="note">— {s.pen_name}</span></div>
      </section>

      {lead && (
        <section className="section wrap home-sec">
          <div className="now-reading">
            <Link href={`/books/${lead.slug}`} aria-label={lead.title}><Cover book={lead} ribbon={lead.status === 'preorder' ? { label: 'Pre-order', tone: 'red' } : lead.access === 'free' ? { label: 'Free' } : { label: 'New' }} sizes="340px" /></Link>
            <div className="stack" style={{ ['--gap' as string]: '20px' }}>
              <span className="eyebrow"><b>01</b> On the desk now</span>
              <h2 className="h2">{lead.title}</h2>
              {lead.tagline && <p className="lede">{lead.tagline}</p>}
              {lead.blurb && <p className="muted" style={{ maxWidth: '36em' }}>{excerpt(lead.blurb, 230)}</p>}
              <div className="row"><Link className="btn" href={`/books/${lead.slug}`}>{lead.access === 'free' ? 'Start reading' : lead.status === 'preorder' ? 'Pre-order' : 'Read the first chapter'}</Link><span className="price" style={{ fontWeight: 600 }}>{priceLabel(lead, cur)}</span></div>
            </div>
          </div>
        </section>
      )}

      <section className="section wrap home-sec" id="library">
        <div className="sec-head">
          <div className="txt"><span className="eyebrow"><b>02</b> The library</span><h2 className="h2">Every book, one shelf.</h2></div>
          <Link className="linkish" href="/library">See all books →</Link>
        </div>
        {books.length ? <div className="shelf">{books.slice(0, 8).map((b) => <BookCard key={b.id} book={b} cur={cur} owned={shelf.owned.has(b.id)} />)}</div> : <div className="empty"><p className="h3">The shelves are being filled.</p><p>The first books arrive soon.</p></div>}
      </section>

      {cast.length > 0 && (
        <section className="section wrap home-sec">
          <div className="sec-head">
            <div className="txt"><span className="eyebrow"><b>03</b> The cast</span><h2 className="h2">Faces you will not forget.</h2></div>
            <span className="note">meet them →</span>
          </div>
          <div className="cast-strip">
            {cast.slice(0, 6).map((c) => (
              <Link key={c.id} href={`/cast/${c.slug}`} className="cast-chip" style={{ ['--a' as string]: c.accent_color || '#5a17ff' }}>
                <span className="pic">{c.image_url ? <Img src={c.image_url} alt={c.name} sizes="160px" /> : <b>{c.name.slice(0, 1)}</b>}</span>
                <span className="nm">{c.name}</span><span className="rl">{c.role ?? c.epithet}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section wrap home-sec">
        <div className="feature-band">
          <span className="eyebrow" style={{ color: '#b9a6ff' }}><b style={{ color: '#fff' }}>04</b> Beyond the page</span>
          <h2 className="h2" style={{ margin: '16px 0 32px', maxWidth: '16em' }}>The world keeps going after the last chapter.</h2>
          <div className="rooms">
            <Link className="door" href="/worlds"><span className="n">ATLAS</span><div><h3>Maps &amp; lore</h3><p>Walk the realm, pin by pin. Family trees, histories, secrets.</p></div></Link>
            <Link className="door" href="/vault"><span className="n">VAULT</span><div><h3>Bonus scenes</h3><p>Deleted scenes, short stories and early releases.</p></div></Link>
            {s.chat_enabled && <Link className="door" href="/salon"><span className="n">SALON</span><div><h3>The reader chat</h3><p>Talk about the books with people who feel the same way.</p></div></Link>}
            {s.ai_enabled && <Link className="door" href="/ask"><span className="n">ASK</span><div><h3>Ask the Realm</h3><p>A spoiler-safe guide that only knows what you have read.</p></div></Link>}
          </div>
        </div>
      </section>

      {s.membership_enabled && plan && (
        <section className="section wrap home-sec">
          <div className="split">
            <div className="stack" style={{ ['--gap' as string]: '18px' }}>
              <span className="eyebrow"><b>05</b> The inner circle</span>
              <h2 className="h2">Read first. Read more.</h2>
              <p className="lede">Members get new chapters before anyone else, plus the whole Vault.</p>
            </div>
            <div className="card plan-card">
              <h3 className="h3">{plan.name}</h3>
              {(() => { const c = chooseCurrency(plan, cur); return c ? <p className="price">{money(priceIn(plan, c)!, c)} <small>/ {plan.interval === 'annually' ? 'year' : 'month'}</small></p> : null; })()}
              <ul className="perks">{plan.perks.map((p) => <li key={p}>{p}</li>)}</ul>
              <Link className="btn" href="/membership">Join the inner circle</Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

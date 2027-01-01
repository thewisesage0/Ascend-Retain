import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { Cover } from '@/components/BookCard';
import Stars from '@/components/Stars';
import JsonLd from '@/components/JsonLd';
import BuyButton from '@/components/BuyButton';
import ShareButtons from '@/components/ShareButtons';
import ReviewForm from '@/components/ReviewForm';
import AgeGate from '@/components/AgeGate';
import Img from '@/components/Img';
import { claimFree, deleteReview, toggleWishlist } from '@/app/actions/reader';
import { getBook, getBookFiles, getBooks, getCharacterLinks, getCharacters, getChapters, getMyReview, getReviews, getSeries, getSettings, getShelf, getViewer, resumeChapter } from '@/lib/data';
import { chooseCurrency, excerpt, longDate, money, preferredCurrency, priceIn, readingMinutes } from '@/lib/format';
import { siteUrl } from '@/lib/env';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [b, s] = await Promise.all([getBook(slug), getSettings()]);
  if (!b) return { title: 'Book not found' };
  const desc = b.seo_description || excerpt(b.tagline ? `${b.tagline} ${b.blurb ?? ''}` : b.blurb, 158) || `${b.title} by ${s.pen_name}`;
  return {
    title: b.seo_title || `${b.title} by ${s.pen_name}`, description: desc, alternates: { canonical: `/books/${b.slug}` },
    keywords: [b.title, s.pen_name, ...(b.genre ? [b.genre] : []), ...b.tags],
    openGraph: { type: 'book', title: b.title, description: desc, url: `/books/${b.slug}`, images: b.cover_url ? [{ url: b.cover_url, alt: `Cover of ${b.title}` }] : undefined },
    twitter: { card: 'summary_large_image', title: b.title, description: desc, images: b.cover_url ? [b.cover_url] : undefined },
  };
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const b = await getBook(slug);
  if (!b) notFound();
  const [s, viewer, shelf, chapters, reviews, series, links, cast, files, all, h] = await Promise.all([
    getSettings(), getViewer(), getShelf(), getChapters(b.id), getReviews(b.id), getSeries(), getCharacterLinks(), getCharacters(), getBookFiles(b.id), getBooks(), headers(),
  ]);
  const cur = preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency);
  const owned = shelf.owned.has(b.id) || viewer.isAuthor;
  const mine = viewer.user ? await getMyReview(b.id, viewer.user.id) : null;
  const sr = series.find((x) => x.id === b.series_id);
  const sibling = sr ? all.filter((x) => x.series_id === sr.id && x.id !== b.id) : [];
  const inBook = cast.filter((c) => links.books.some((l) => l.book_id === b.id && l.character_id === c.id) || c.first_book_id === b.id).slice(0, 8);
  const charge = chooseCurrency(b, cur);
  const price = charge ? money(priceIn(b, charge)!, charge) : null;
  const words = chapters.reduce((n, c) => n + c.word_count, 0);
  const unlocked = (n: number, early: string | null) => (b.access === 'free' || n <= b.free_chapters || owned) && (!early || new Date(early) <= new Date() || !!shelf.member || viewer.isAuthor) && b.status === 'published';
  const back = `/books/${b.slug}`;
  const progress = shelf.progress.find((p) => p.book_id === b.id);
  const url = `${siteUrl()}${back}`;
  const wished = shelf.wishlist.has(b.id);

  return (
    <div className="wrap">
      {b.mature && s.age_gate && <AgeGate />}
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'Book', name: b.title, author: { '@type': 'Person', name: s.pen_name }, url, image: b.cover_url ?? undefined, genre: b.genre ?? undefined, inLanguage: b.language, description: excerpt(b.blurb || b.tagline, 300),
          ...(b.rating && b.rating.count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: b.rating.average, reviewCount: b.rating.count } } : {}),
          ...(charge ? { offers: { '@type': 'Offer', price: (priceIn(b, charge)! / 100).toFixed(2), priceCurrency: charge, availability: b.status === 'preorder' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock', url } } : b.access === 'free' ? { offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url } } : {}) },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Library', item: `${siteUrl()}/library` }, { '@type': 'ListItem', position: 2, name: b.title, item: url }] },
      ]} />

      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/library">Library</Link>{sr && <> / <Link href={`/worlds/${sr.slug}`}>{sr.title}</Link></>} / <span aria-current="page">{b.title}</span></nav>

      <div className="book-hero" style={b.cover_url ? { ['--cv' as string]: `url(${JSON.stringify(b.cover_url)})` } : undefined}>
        <div className="book-cover-col"><Cover book={b} ribbon={owned ? { label: 'Yours', tone: 'dark' } : b.status === 'preorder' ? { label: 'Pre-order', tone: 'red' } : b.access === 'free' ? { label: 'Free' } : null} priority sizes="(max-width: 860px) 70vw, 420px" /></div>
        <div className="stack" style={{ ['--gap' as string]: '20px' }}>
          <span className="eyebrow">{b.genre && <b>{b.genre}</b>}{sr && <span>{sr.title}{b.series_order ? ` · Book ${b.series_order}` : ''}</span>}{b.mature && <span className="chip solid">18+</span>}</span>
          <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,80px)' }}>{b.title}</h1>
          {b.subtitle && <p className="h3 muted">{b.subtitle}</p>}
          {b.rating && b.rating.count > 0 && <Stars value={b.rating.average} count={b.rating.count} size={18} />}
          {b.tagline && <p className="lede"><em>{b.tagline}</em></p>}

          <div className="buy-box">
            {b.status === 'preorder' && <p className="chip warn">Out {b.release_at ? longDate(b.release_at) : 'soon'}. Pre-order now and it unlocks on the day.</p>}
            {owned ? (
              <div className="row">
                {b.status === 'published' ? <Link className="btn" href={`/read/${b.slug}/${resumeChapter(shelf, b.id)}`}>{progress && (progress.chapter_number ?? 1) > 1 ? `Continue, chapter ${progress.chapter_number}` : 'Start reading'}</Link> : <span className="chip ok">It is on your shelf. It opens on release day.</span>}
                <Link className="btn ghost" href="/bookshelf">My bookshelf</Link>
              </div>
            ) : b.access === 'free' ? (
              <div className="row">
                {viewer.user ? <form action={claimFree}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="slug" value={b.slug} /><button className="btn">Add to my shelf &amp; read</button></form>
                  : <Link className="btn" href={`/signup?next=${encodeURIComponent(back)}`}>Sign up free to read</Link>}
                {chapters[0] && <Link className="btn ghost" href={`/read/${b.slug}/1`}>Read a sample</Link>}
              </div>
            ) : (
              <div className="row">
                {charge ? <BuyButton kind="book" id={b.id} currency={charge} back={back} label={`${b.status === 'preorder' ? 'Pre-order' : 'Buy'} · ${price}`} /> : <span className="chip">Price coming soon</span>}
                {b.status === 'published' && b.free_chapters > 0 && chapters[0] && <Link className="btn ghost" href={`/read/${b.slug}/1`}>Read {b.free_chapters === 1 ? 'chapter one' : `${b.free_chapters} chapters`} free</Link>}
              </div>
            )}
            {!owned && charge && chooseCurrency(b, charge === 'NGN' ? 'USD' : 'NGN') !== charge && (
              <p className="small muted">Also {money(priceIn(b, charge === 'NGN' ? 'USD' : 'NGN')!, charge === 'NGN' ? 'USD' : 'NGN')}. Pay by card, bank transfer or USSD through Paystack.</p>
            )}
            {!owned && charge && !priceIn(b, charge === 'NGN' ? 'USD' : 'NGN') && <p className="small muted">Pay by card, bank transfer or USSD through Paystack.</p>}
            <div className="row" style={{ marginTop: 6 }}>
              <form action={toggleWishlist}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="slug" value={b.slug} /><button className="btn small ghost" aria-pressed={wished}>{wished ? '♥ On my wishlist' : '♡ Save for later'}</button></form>
            </div>
          </div>

          {b.blurb && <div className="prose dropcap">{b.blurb.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
          {b.content_warnings && <p className="small muted"><strong>Content notes:</strong> {b.content_warnings}</p>}

          <dl className="kv">
            {b.genre && <><dt>Genre</dt><dd>{b.genre}</dd></>}
            <dt>Language</dt><dd>{b.language}</dd>
            {chapters.length > 0 && <><dt>Length</dt><dd>{chapters.length} chapter{chapters.length > 1 ? 's' : ''}{words > 0 && <> · about {readingMinutes(words)} min read</>}</dd></>}
            {b.published_at && b.status === 'published' && <><dt>Released</dt><dd>{longDate(b.published_at)}</dd></>}
          </dl>
          {b.tags.length > 0 && <div className="row" style={{ gap: 6 }}>{b.tags.map((t) => <Link key={t} className="chip" href={`/library?q=${encodeURIComponent(t)}`}>{t}</Link>)}</div>}
          {b.external_links?.length > 0 && <p className="small">Also at: {b.external_links.map((l, i) => <span key={l.url}>{i > 0 && ' · '}<a className="linkish" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a></span>)}</p>}
          {owned && b.allow_download && files.length > 0 && b.status === 'published' && (
            <div className="row"><span className="label">Download</span>{files.map((f) => <a key={f.id} className="btn small ghost" href={`/api/download/${f.id}`}>{f.format.toUpperCase()}</a>)}</div>
          )}
          <ShareButtons url={url} text={`${b.title} by ${s.pen_name}`} />
        </div>
      </div>

      {chapters.length > 0 && (
        <section className="section" aria-labelledby="toc">
          <div className="chapter-mark"><span className="n">{String(chapters.length).padStart(2, '0')}</span><div><span className="eyebrow">Table of contents</span><h2 className="h2" id="toc">Chapters</h2></div></div>
          <ol className="toc">
            {chapters.map((c) => {
              const ok = unlocked(c.number, c.early_access_until), early = c.early_access_until && new Date(c.early_access_until) > new Date();
              const row = <><span className="no">{String(c.number).padStart(2, '0')}</span><span className="tt">{c.title}</span><span className="tail">{early && !ok ? 'Members first' : ok ? `${readingMinutes(c.word_count)} min` : 'Locked'}</span></>;
              return <li key={c.id}>{ok ? <Link href={`/read/${b.slug}/${c.number}`}>{row}</Link> : <span className="locked">{row}</span>}</li>;
            })}
          </ol>
        </section>
      )}

      {inBook.length > 0 && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow">In this book</span><h2 className="h2">Meet the people.</h2></div></div>
          <div className="cast-strip">{inBook.map((c) => (
            <Link key={c.id} href={`/cast/${c.slug}`} className="cast-chip" style={{ ['--a' as string]: c.accent_color || '#5a17ff' }}>
              <span className="pic">{c.image_url ? <Img src={c.image_url} alt={c.name} sizes="150px" /> : <b>{c.name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</span><span className="nm">{c.name}</span><span className="rl">{c.role ?? ''}</span>
            </Link>))}</div>
        </section>
      )}

      {sibling.length > 0 && (
        <section className="section"><div className="sec-head"><div className="txt"><span className="eyebrow">More in {sr!.title}</span></div></div>
          <div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>{sibling.map((x) => <Link key={x.id} href={`/books/${x.slug}`} style={{ width: 150 }}><Cover book={x} sizes="150px" /></Link>)}</div></section>
      )}

      <section className="section" id="reviews">
        <div className="sec-head"><div className="txt"><span className="eyebrow">Readers say</span><h2 className="h2">Reviews</h2></div>{b.rating && <Stars value={b.rating.average} count={b.rating.count} size={20} />}</div>
        <div className="split">
          <div>
            {viewer.user ? <ReviewForm bookId={b.id} slug={b.slug} mine={mine} /> : <div className="card flat stack"><p>Sign in to rate this book and leave a review.</p><Link className="btn" href={`/login?next=${encodeURIComponent(back + '#reviews')}`}>Sign in</Link></div>}
            {mine && <form action={deleteReview} style={{ marginTop: 10 }}><input type="hidden" name="book_id" value={b.id} /><input type="hidden" name="slug" value={b.slug} /><button className="linkish small">Delete my review</button></form>}
          </div>
          <div className="reviews">
            {reviews.length ? reviews.map((r) => (
              <article key={r.id} className="review">
                <div className="row"><Stars value={r.rating} size={14} />{r.verified && <span className="chip ok">Verified reader</span>}</div>
                {r.title && <h3 className="h3" style={{ fontSize: 18 }}>{r.title}</h3>}
                {r.body && <p className="serif">{r.body}</p>}
                <p className="small muted">{r.members?.display_name ?? 'A reader'} · {longDate(r.created_at)}</p>
              </article>
            )) : <p className="muted">No reviews yet. Be the first.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}

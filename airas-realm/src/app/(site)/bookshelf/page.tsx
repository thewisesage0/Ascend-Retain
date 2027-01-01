import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Cover } from '@/components/BookCard';
import { getAnnouncements, getBooks, getChapters, getShelf, getViewer, resumeChapter } from '@/lib/data';
import { longDate } from '@/lib/format';
import { markNotificationsSeen } from '@/app/actions/reader';

export const metadata: Metadata = { title: 'My bookshelf', robots: { index: false } };

export default async function Bookshelf() {
  const v = await getViewer();
  if (!v.user) redirect('/login?next=/bookshelf');
  const [books, shelf, notes] = await Promise.all([getBooks(), getShelf(), getAnnouncements(6)]);
  const counts = new Map(await Promise.all(books.filter((b) => shelf.owned.has(b.id)).map(async (b) => [b.id, (await getChapters(b.id)).length] as const)));
  const mine = books.filter((b) => shelf.owned.has(b.id));
  const wish = books.filter((b) => shelf.wishlist.has(b.id) && !shelf.owned.has(b.id));
  const reading = mine.filter((b) => shelf.progress.some((p) => p.book_id === b.id && !p.finished));
  const fresh = notes.filter((n) => !v.notifSeenAt || n.created_at > v.notifSeenAt);
  const pct = (id: string) => { const p = shelf.progress.find((x) => x.book_id === id); const t = counts.get(id) ?? 0; return p && t ? Math.min(100, Math.round((((p.chapter_number ?? 1) - 1 + (p.position ?? 0)) / t) * 100)) : 0; };
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Hello, {v.name ?? 'reader'}</b>{shelf.member && <span className="chip ok">Inner circle</span>}</span>
        <h1 className="h1">Your shelf.</h1>
      </header>

      {notes.length > 0 && (
        <section className="card flat stack" style={{ marginBottom: 40 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="eyebrow"><b>News from the realm</b>{fresh.length > 0 && <span className="chip solid">{fresh.length} new</span>}</span>{fresh.length > 0 && <form action={markNotificationsSeen}><button className="linkish small">Mark as read</button></form>}</div>
          {notes.map((n) => <p key={n.id}><strong>{n.title}</strong>{n.body && <> · <span className="muted">{n.body}</span></>} {n.url && <Link className="linkish" href={n.url}>Open →</Link>} <span className="small muted">{longDate(n.created_at)}</span></p>)}
        </section>
      )}

      {reading.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <span className="eyebrow">Continue reading</span>
          <div className="shelf-row">{reading.map((b) => (
            <div key={b.id} className="continue"><div style={{ width: 120 }}><Cover book={b} sizes="120px" /></div>
              <div className="stack" style={{ ['--gap' as string]: '8px' }}><span className="h3">{b.title}</span><div className="bar" role="progressbar" aria-valuenow={pct(b.id)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct(b.id)}%` }} /></div><span className="small muted">{pct(b.id)}% read</span><Link className="btn small" href={`/read/${b.slug}/${resumeChapter(shelf, b.id)}`}>Continue</Link></div></div>))}</div>
        </section>
      )}

      <section className="section">
        <div className="sec-head"><div className="txt"><span className="eyebrow">Yours</span><h2 className="h2">My books</h2></div></div>
        {mine.length ? <div className="shelf">{mine.map((b) => <Link key={b.id} href={`/books/${b.slug}`} className="book-card"><Cover book={b} sizes="(max-width: 700px) 44vw, 220px" /><span className="h3">{b.title}</span></Link>)}</div>
          : <div className="empty"><p className="h3">Your shelf is empty.</p><p>Free books go straight on it. Paid ones appear the moment you buy.</p><Link className="btn" href="/library">Browse the library</Link></div>}
      </section>

      {wish.length > 0 && <section className="section"><div className="sec-head"><div className="txt"><span className="eyebrow">Someday</span><h2 className="h2">Wishlist</h2></div></div><div className="shelf">{wish.map((b) => <Link key={b.id} href={`/books/${b.slug}`} className="book-card"><Cover book={b} sizes="(max-width: 700px) 44vw, 220px" /><span className="h3">{b.title}</span></Link>)}</div></section>}
    </div>
  );
}

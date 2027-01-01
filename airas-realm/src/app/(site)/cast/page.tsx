import type { Metadata } from 'next';
import Link from 'next/link';
import Img from '@/components/Img';
import { getBooks, getCharacterLinks, getCharacters, getSettings, getShelf, getViewer } from '@/lib/data';
import { isRevealed } from '@/lib/reveal';

export const metadata: Metadata = { title: 'The Cast', description: 'Meet the characters: portraits, personalities, powers and the people they love and fight.', alternates: { canonical: '/cast' } };

export default async function Cast({ searchParams }: { searchParams: Promise<{ book?: string }> }) {
  const { book = '' } = await searchParams;
  const [, cast, books, links, shelf, viewer] = await Promise.all([getSettings(), getCharacters(), getBooks(), getCharacterLinks(), getShelf(), getViewer()]);
  const inBook = (id: string, bid: string) => links.books.some((l) => l.character_id === id && l.book_id === bid) || cast.find((c) => c.id === id)?.first_book_id === bid;
  const list = cast.filter((c) => !book || inBook(c.id, book));
  const used = books.filter((b) => cast.some((c) => inBook(c.id, b.id)));
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Chapter Two</b> The cast</span>
        <h1 className="h1">Faces you will<br />not forget.</h1>
        <p className="lede">Portraits, secrets and who loves whom. Some faces stay hidden until you have read far enough. No spoilers here.</p>
        {used.length > 1 && <div className="tabs"><Link className="tab" href="/cast" aria-current={!book}>Everyone</Link>{used.map((b) => <Link key={b.id} className="tab" href={`/cast?book=${b.id}`} aria-current={book === b.id}>{b.title}</Link>)}</div>}
      </header>
      {list.length ? (
        <div className="cast-grid">
          {list.map((c) => {
            const open = isRevealed(shelf.progress, c.reveal_book_id, c.reveal_chapter, viewer.isAuthor);
            const gate = books.find((b) => b.id === c.reveal_book_id);
            return open ? (
              <Link key={c.id} href={`/cast/${c.slug}`} className="cast-card" style={{ ['--a' as string]: c.accent_color || '#5a17ff' }}>
                <span className="portrait">{c.image_url ? <Img src={c.image_url} alt={c.name} sizes="(max-width: 700px) 46vw, 280px" /> : <b>{c.name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</span>
                <span className="nm">{c.name}</span><span className="ep">{c.epithet || c.role}</span>
                {c.quote && <q>{c.quote}</q>}
              </Link>
            ) : (
              <div key={c.id} className="cast-card hidden" aria-label="Hidden character">
                <span className="portrait"><b>?</b></span><span className="nm">Someone hidden</span><span className="ep">Appears in chapter {c.reveal_chapter} of {gate?.title ?? 'a book'}</span>
              </div>
            );
          })}
        </div>
      ) : <div className="empty"><p className="h3">No characters yet.</p><p>They are still warming up backstage.</p></div>}
    </div>
  );
}

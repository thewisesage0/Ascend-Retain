import type { Metadata } from 'next';
import Link from 'next/link';
import { getBooks, getRooms, getSettings, getShelf, getViewer } from '@/lib/data';

export const metadata: Metadata = { title: 'The Salon', description: 'Reader chat rooms for every book and series.', alternates: { canonical: '/salon' } };

export default async function Salon() {
  const [rooms, books, s, v, shelf] = await Promise.all([getRooms(), getBooks(), getSettings(), getViewer(), getShelf()]);
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Chapter Nine</b> The salon</span>
        <h1 className="h1">Talk it over<br />with other readers.</h1>
        <p className="lede">A room for every book. Mark spoilers, be kind, and the author will look in.</p>
      </header>
      {!s.chat_enabled ? <div className="empty"><p className="h3">The Salon is closed for now.</p></div> : rooms.length ? (
        <div className="door-grid">
          {rooms.map((r) => {
            const b = books.find((x) => x.id === r.book_id), locked = r.access === 'members' && !shelf.member && !v.isAuthor || r.access === 'readers' && !(b && shelf.owned.has(b.id)) && !v.isAuthor;
            return (
              <Link key={r.id} href={`/salon/${r.slug}`} className="door">
                <span className="eyebrow"><b>{r.access === 'public' ? 'Open to all' : r.access === 'members' ? 'Inner circle' : 'Readers of the book'}</b>{locked && <span>Locked</span>}</span>
                <span className="h3">{r.name}</span>{r.description && <span className="muted">{r.description}</span>}
              </Link>
            );
          })}
        </div>
      ) : <div className="empty"><p className="h3">No rooms yet.</p></div>}
    </div>
  );
}

import Link from 'next/link';
import Img from './Img';
import Stars from './Stars';
import { money, chooseCurrency, priceIn, shortDate } from '@/lib/format';
import type { BookCard as Card, Currency } from '@/lib/types';

export function Cover({ book, ribbon, sizes, priority }: { book: Pick<Card, 'title' | 'cover_url'>; ribbon?: { label: string; tone?: '' | 'red' | 'dark' } | null; sizes?: string; priority?: boolean }) {
  return (
    <span className="cover">
      {book.cover_url ? <Img src={book.cover_url} alt={`Cover of ${book.title}`} sizes={sizes} priority={priority} /> : <span className="ph">{book.title}</span>}
      {ribbon && <span className={`ribbon ${ribbon.tone ?? ''}`}>{ribbon.label}</span>}
    </span>
  );
}

export function priceLabel(b: Card, cur: Currency): string {
  if (b.access === 'free') return 'Free';
  const c = chooseCurrency(b, cur);
  return c ? money(priceIn(b, c)!, c) : 'Coming soon';
}

export default function BookCard({ book, cur, owned, priority }: { book: Card; cur: Currency; owned?: boolean; priority?: boolean }) {
  const ribbon = owned ? { label: 'Yours', tone: 'dark' as const } : book.status === 'preorder' ? { label: 'Pre-order', tone: 'red' as const } : book.access === 'free' ? { label: 'Free' } : null;
  return (
    <article className="book-card">
      <Link href={`/books/${book.slug}`} aria-label={book.title} prefetch={false}>
        <Cover book={book} ribbon={ribbon} priority={priority} sizes="(max-width: 700px) 46vw, (max-width: 1100px) 28vw, 240px" />
      </Link>
      <div className="meta">
        {book.genre && <span className="kind">{book.genre}</span>}
        <h3><Link href={`/books/${book.slug}`}>{book.title}</Link></h3>
        {book.rating && book.rating.count > 0 && <Stars value={book.rating.average} count={book.rating.count} size={13} />}
        <span className="price">{book.status === 'preorder' && book.release_at ? `Out ${shortDate(book.release_at)}` : priceLabel(book, cur)}</span>
      </div>
    </article>
  );
}

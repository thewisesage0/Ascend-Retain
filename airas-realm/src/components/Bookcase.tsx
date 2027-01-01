'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import Img from './Img';

export type CaseBook = { id: string; slug: string; title: string; genre: string | null; line: string | null; price: string; cover: string | null; spine: string | null; cta: string };

/** Dark lettering on a pale spine, white on everything else. */
const lettering = (hex: string | null) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? ''); if (!m) return '#fff';
  const n = parseInt(m[1], 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.62 ? '#12052e' : '#fff';
};

/** A real shelf: the books stand spine-out, and the one you choose turns to face you. */
export default function Bookcase({ books }: { books: CaseBook[] }) {
  const [at, setAt] = useState(0);
  const row = useRef<HTMLUListElement>(null);
  const b = books[at];
  const pick = (i: number, focus = false) => {
    const n = (i + books.length) % books.length; setAt(n);
    const el = row.current?.children[n] as HTMLElement | undefined;
    if (focus) el?.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
    const r = row.current; if (r && el && r.scrollWidth > r.clientWidth) r.scrollTo({ left: el.offsetLeft - r.clientWidth / 2 + el.offsetWidth, behavior: 'smooth' });
  };
  return (
    <div className="bookcase" onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); pick(at + 1, true); } if (e.key === 'ArrowLeft') { e.preventDefault(); pick(at - 1, true); } }}>
      <ul className="bk-row" ref={row}>
        {books.map((x, i) => (
          <li key={x.id} className={`bk${i === at ? ' out' : ''}`} style={{ ['--sp' as string]: x.spine || '#1d0a47', ['--lt' as string]: lettering(x.spine) }}>
            <div className="bk-in">
              <button className="bk-spine" tabIndex={i === at ? -1 : 0} aria-hidden={i === at} aria-label={`Take out ${x.title}`} onClick={() => pick(i)}><span>{x.title}</span></button>
              <Link className="bk-cover" href={`/books/${x.slug}`} tabIndex={i === at ? 0 : -1} aria-hidden={i !== at} aria-label={`Open ${x.title}`} prefetch={false}>
                {x.cover ? <Img eager src={x.cover} alt={`Cover of ${x.title}`} sizes="(max-width: 700px) 260px, 420px" /> : <span className="ph">{x.title}</span>}
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <div className="bk-board" aria-hidden="true" />
      <div className="bk-card" key={b.id} aria-live="polite">
        <h3>{b.title}</h3>
        <p className="kind">{b.genre}{b.genre && ' · '}{b.price}</p>
        {b.line && <p className="line">{b.line}</p>}
        <Link className="btn" href={`/books/${b.slug}`}>{b.cta}</Link>
      </div>
    </div>
  );
}

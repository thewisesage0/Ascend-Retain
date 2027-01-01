'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

export type HeroBook = { slug: string; name: string; kind: string; line: string; cover: string; cta: string };

/** The opening scene: a closed book in a dark room. Scrolling opens it. The motion lives in hero/book.js; every link here works without it. */
export default function Hero({ books, penName, title, tagline }: { books: HeroBook[]; penName: string; title: string; tagline: string }) {
  const root = useRef<HTMLElement>(null);
  const key = JSON.stringify([books, penName, title, tagline]);
  useEffect(() => {
    const el = root.current; if (!el) return;
    let stop = () => {}, gone = false;
    const [b, p, t, l] = JSON.parse(key);
    import('./hero/book.js').then(({ mountBook }) => { if (!gone) stop = mountBook(el, { books: b, penName: p, title: t, tagline: l }); });
    return () => { gone = true; stop(); };
  }, [key]);
  const words = title.trim().split(/\s+/), a = words.length > 1 ? words.slice(0, -1).join(' ') : title, b = words.length > 1 ? words.at(-1) : '';

  return (
    <section className="opening" ref={root} style={{ ['--beats' as string]: books.length + 3 }} aria-label={title}>
      <div className="room">
        <h1 className="opening-title"><span><i>{a}</i></span> {b && <span><i>{b}</i></span>}</h1>
        <div className="flood" aria-hidden="true" />
        <canvas aria-hidden="true" />
        <p className="opening-line">{tagline}</p>
        <p className="opening-cue" aria-hidden="true">Scroll to open the book</p>
        <p className="turn-cap" aria-hidden="true"><b /><i /></p>
        <a className="btn turn-cta" href="/library">Open this book</a>
        <div className="veil" aria-hidden="true" />
        <ul className="opening-list">{books.map((x) => <li key={x.slug}><Link href={`/books/${x.slug}`} prefetch={false}>{x.name}, {x.kind}</Link></li>)}</ul>
      </div>
    </section>
  );
}

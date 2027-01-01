'use client';
import { useEffect, useRef } from 'react';

export type HeroBook = { slug: string; name: string; kind: string; cover: string; thumb: string; spine?: string | null; crop?: [number, number, number, number] | null };

/** The opening scene. All the motion lives in engine.js, which is given this one element and the books to show. */
export default function Hero({ books, penName, title, tagline }: { books: HeroBook[]; penName: string; title: string; tagline: string }) {
  const root = useRef<HTMLElement>(null);
  const words = title.trim().split(/\s+/);
  const half = Math.max(1, Math.ceil(words.length / 2));
  const titleA = (words.slice(0, half).join(' ') || 'Aira’s').toUpperCase().replace(/'/g, '’');
  const titleB = (words.slice(half).join(' ') || 'Realm').toUpperCase();

  useEffect(() => {
    const el = root.current;
    if (!el || !books.length) return;
    let stop = () => {};
    let gone = false;
    import('./hero/engine.js').then(({ mountHero }) => {
      if (!gone) stop = mountHero(el, { books, penName, titleA, titleB });
    });
    return () => { gone = true; stop(); };
  }, [books, penName, titleA, titleB]);

  return (
    <main className="hero" id="hero" ref={root}>
      <h1 className="sr">{title}</h1>
      <canvas id="stage" aria-hidden="true" />
      <img className="flatimg" id="flatimg" alt="" />

      <section className="foot" id="books" aria-label="Books">
        <p className="line">{tagline}</p>
        <div className="rail" id="rail" role="group" aria-label="Choose a book" />
        <div className="now">
          <div className="cap" aria-live="polite">
            <h2><a id="bt" href="/library" /></h2>
            <p id="bg" />
          </div>
          <button className="cta" id="look" type="button">Closer look</button>
        </div>
      </section>

      <section className="near" id="near" aria-label="Closer look" hidden>
        <h2 id="nt" />
        <p id="ng" />
        <p className="hint">Drag to turn the book.</p>
        <button className="cta" id="shut" type="button">Back to the realm</button>
        <a className="cta alt" id="open" href="/library">Open the book</a>
      </section>
    </main>
  );
}

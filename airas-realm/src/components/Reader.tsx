'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { track } from '@/lib/track-client';

type Theme = 'paper' | 'sepia' | 'night';
type Props = { bookId: string; chapterId: string; slug: string; bookTitle: string; chapterTitle: string; number: number; total: number; prev: string | null; next: string | null; signedIn: boolean; startAt: number; done: boolean; toc: { n: number; title: string; ok: boolean }[] };

/** The reading room: calm type, three paper tones, and the place you stopped is always remembered. */
export default function Reader(p: Props & { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('paper');
  const [size, setSize] = useState(20);
  const [panel, setPanel] = useState<'' | 'type' | 'toc'>('');
  const [pct, setPct] = useState(0);
  const [hide, setHide] = useState(false);
  const page = useRef<HTMLElement>(null);
  const last = useRef(0);

  useEffect(() => {
    setTheme((localStorage.getItem('aira_theme') as Theme) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper'));
    setSize(Number(localStorage.getItem('aira_size')) || 20);
    track('read');
  }, []);
  useEffect(() => { localStorage.setItem('aira_theme', theme); localStorage.setItem('aira_size', String(size)); }, [theme, size]);

  /* Jump back to where she stopped, once. */
  useEffect(() => {
    if (p.startAt > 0.02 && p.startAt < 0.98) requestAnimationFrame(() => { const h = document.documentElement.scrollHeight - innerHeight; scrollTo({ top: h * p.startAt }); });
  }, [p.startAt]);

  /* Progress line, a hiding top bar, and saving the place every few seconds. */
  useEffect(() => {
    let y = scrollY, timer: ReturnType<typeof setTimeout> | undefined;
    const save = (done = false) => {
      if (!p.signedIn) return;
      const body = JSON.stringify({ book: p.bookId, chapter: p.chapterId, pos: last.current, done });
      navigator.sendBeacon?.('/api/progress', new Blob([body], { type: 'application/json' })) || fetch('/api/progress', { method: 'POST', body, keepalive: true });
    };
    const on = () => {
      const h = document.documentElement.scrollHeight - innerHeight, v = h > 0 ? scrollY / h : 1;
      last.current = Math.min(1, Math.max(0, v)); setPct(last.current);
      setHide(scrollY > y + 6 && scrollY > 200 ? true : scrollY < y - 6 ? false : hide); y = scrollY;
      clearTimeout(timer); timer = setTimeout(() => save(last.current > .97), 1500);
    };
    addEventListener('scroll', on, { passive: true });
    const vis = () => document.visibilityState === 'hidden' && save(last.current > .97);
    document.addEventListener('visibilitychange', vis);
    save(false);
    return () => { removeEventListener('scroll', on); document.removeEventListener('visibilitychange', vis); clearTimeout(timer); save(last.current > .97); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.chapterId, p.bookId, p.signedIn]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' && p.next) location.href = p.next; if (e.key === 'ArrowLeft' && p.prev) location.href = p.prev; if (e.key === 'Escape') setPanel(''); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [p.next, p.prev]);

  return (
    <div className={`reader t-${theme}`} style={{ ['--fs' as string]: `${size}px` }}>
      <div className="r-line" aria-hidden="true"><i style={{ width: `${pct * 100}%` }} /></div>
      <header className={`r-bar${hide && !panel ? ' hide' : ''}`}>
        <Link href={`/books/${p.slug}`} className="r-back" aria-label="Back to the book">←<span> {p.bookTitle}</span></Link>
        <span className="r-ch">Chapter {p.number} of {p.total}</span>
        <div className="r-tools">
          <button onClick={() => setPanel(panel === 'toc' ? '' : 'toc')} aria-expanded={panel === 'toc'}>Contents</button>
          <button onClick={() => setPanel(panel === 'type' ? '' : 'type')} aria-expanded={panel === 'type'} aria-label="Text settings">Aa</button>
        </div>
      </header>

      {panel === 'type' && (
        <div className="r-panel" role="dialog" aria-label="Text settings">
          <div className="r-row"><span>Text size</span><div><button onClick={() => setSize(Math.max(16, size - 2))} aria-label="Smaller">A−</button><button onClick={() => setSize(Math.min(32, size + 2))} aria-label="Larger">A+</button></div></div>
          <div className="r-row"><span>Paper</span><div>{(['paper', 'sepia', 'night'] as Theme[]).map((t) => <button key={t} className={`sw sw-${t}`} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t}</button>)}</div></div>
        </div>
      )}
      {panel === 'toc' && (
        <div className="r-panel toc-panel" role="dialog" aria-label="Chapters">
          <ol>{p.toc.map((c) => <li key={c.n}>{c.ok ? <Link href={`/read/${p.slug}/${c.n}`} aria-current={c.n === p.number}>{c.n}. {c.title}</Link> : <span className="lk">{c.n}. {c.title} Locked</span>}</li>)}</ol>
        </div>
      )}

      <article className="r-page" ref={page} onClick={() => panel && setPanel('')}>
        <p className="eyebrow">Chapter {p.number}</p>
        <h1 className="r-title">{p.chapterTitle}</h1>
        <div className="ornament">✦</div>
        <div className="r-body" id="main">{p.children}</div>
        <div className="ornament">✦ ✦ ✦</div>
        <nav className="r-next" aria-label="Chapter navigation">
          {p.prev ? <Link href={p.prev}>← Previous</Link> : <span />}
          {p.next ? <Link className="go" href={p.next}>Next chapter →</Link> : <Link className="go" href={`/books/${p.slug}#reviews`}>The end. Leave a review →</Link>}
        </nav>
      </article>
    </div>
  );
}

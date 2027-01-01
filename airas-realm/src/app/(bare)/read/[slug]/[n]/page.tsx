import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import Reader from '@/components/Reader';
import Markdown from '@/components/Markdown';
import BuyButton from '@/components/BuyButton';
import AgeGate from '@/components/AgeGate';
import { getBook, getChapterBody, getChapters, getSettings, getShelf, getViewer } from '@/lib/data';
import { chooseCurrency, money, preferredCurrency, priceIn } from '@/lib/format';

type Props = { params: Promise<{ slug: string; n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, n } = await params;
  const b = await getBook(slug);
  if (!b) return { title: 'Not found' };
  // Free chapters can be found on Google. Paid text never is.
  const open = b.access === 'free' || Number(n) <= b.free_chapters;
  return { title: `Chapter ${n} · ${b.title}`, robots: open ? { index: true, follow: true } : { index: false, follow: false }, alternates: { canonical: `/read/${slug}/${n}` } };
}

export default async function Chapter({ params }: Props) {
  const { slug, n: ns } = await params;
  const n = Number.parseInt(ns, 10);
  const b = await getBook(slug);
  if (!b || !Number.isFinite(n) || n < 1) notFound();
  const [s, viewer, shelf, chapters, h] = await Promise.all([getSettings(), getViewer(), getShelf(), getChapters(b.id), headers()]);
  const ch = chapters.find((c) => c.number === n);
  if (!ch) notFound();

  const owned = shelf.owned.has(b.id) || viewer.isAuthor;
  const early = (c: { early_access_until: string | null }) => !!c.early_access_until && new Date(c.early_access_until) > new Date();
  const ok = (c: { number: number; early_access_until: string | null }) => b.status === 'published' && (b.access === 'free' || c.number <= b.free_chapters || owned) && (!early(c) || !!shelf.member || viewer.isAuthor);
  const body = await getChapterBody(ch.id);
  const idx = chapters.findIndex((c) => c.number === n);
  const prev = idx > 0 ? `/read/${slug}/${chapters[idx - 1].number}` : null;
  const nextCh = chapters[idx + 1];
  const next = nextCh && ok(nextCh) ? `/read/${slug}/${nextCh.number}` : nextCh ? `/books/${slug}` : null;

  if (body === null) {
    const cur = preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency), charge = chooseCurrency(b, cur);
    const why = b.status !== 'published' ? 'soon' : early(ch) && (b.access === 'free' || owned) ? 'early' : 'paid';
    const back = `/read/${slug}/${n}`;
    return (
      <div className="r-lock">
        {b.mature && s.age_gate && <AgeGate />}
        <div className="card stack center" style={{ ['--gap' as string]: '16px', maxWidth: 520 }}>
          <span className="eyebrow" style={{ justifyContent: 'center' }}><b>🔒</b> Chapter {n}</span>
          <h1 className="h2" style={{ fontSize: 32 }}>{ch.title}</h1>
          {why === 'soon' && <p className="lede" style={{ marginInline: 'auto' }}>This book is not out yet. Pre-order it and it opens on release day.</p>}
          {why === 'early' && <p className="lede" style={{ marginInline: 'auto' }}>Members read this chapter first. It opens for everyone on {new Date(ch.early_access_until!).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.</p>}
          {why === 'paid' && <p className="lede" style={{ marginInline: 'auto' }}>The first {b.free_chapters || 'few'} chapter{b.free_chapters === 1 ? ' is' : 's are'} free. Unlock the rest of <em>{b.title}</em> to keep reading.</p>}
          <div className="row" style={{ justifyContent: 'center' }}>
            {!viewer.user ? <Link className="btn" href={`/login?next=${encodeURIComponent(back)}`}>Sign in</Link>
              : why === 'early' && s.membership_enabled ? <Link className="btn" href="/membership">Join the inner circle</Link>
              : why !== 'early' && charge ? <BuyButton kind="book" id={b.id} currency={charge} back={back} label={`${b.status === 'preorder' ? 'Pre-order' : 'Unlock'} · ${money(priceIn(b, charge)!, charge)}`} /> : null}
            <Link className="btn ghost" href={`/books/${slug}`}>About the book</Link>
          </div>
        </div>
      </div>
    );
  }

  const prog = shelf.progress.find((p) => p.book_id === b.id);
  return (
    <>
      {b.mature && s.age_gate && <AgeGate />}
      <Reader bookId={b.id} chapterId={ch.id} slug={slug} bookTitle={b.title} chapterTitle={ch.title} number={n} total={chapters.length} prev={prev} next={next}
        signedIn={!!viewer.user} startAt={prog?.chapter_number === n ? (prog.position ?? 0) : 0} done={!!prog?.finished}
        toc={chapters.map((c) => ({ n: c.number, title: c.title, ok: ok(c) }))}>
        <Markdown>{body}</Markdown>
      </Reader>
    </>
  );
}

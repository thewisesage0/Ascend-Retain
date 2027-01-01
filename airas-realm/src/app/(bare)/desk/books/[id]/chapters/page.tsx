import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ImportForm } from '@/components/desk/ChapterForms';
import { publishAllChapters } from '@/app/actions/desk';
import { supabaseServer } from '@/lib/supabase/server';
import { demoBooks, demoChapters } from '@/lib/demo';
import { longDate } from '@/lib/format';

export const metadata = { title: 'Chapters' };

export default async function Chapters({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const sb = await supabaseServer();
  const book = sb ? (await sb.from('books').select('id, title').eq('id', id).maybeSingle()).data : demoBooks.find((b) => b.id === id);
  if (!book) notFound();
  const rows = sb ? ((await sb.from('chapters').select('id, number, title, word_count, published, early_access_until').eq('book_id', id).order('number')).data ?? []) : demoChapters.filter((c) => c.book_id === id);
  const drafts = rows.filter((r) => !r.published).length, words = rows.reduce((n, r) => n + (r.word_count ?? 0), 0);
  return (
    <>
      <p className="crumbs"><Link href="/desk/books">Books</Link> / <Link href={`/desk/books/${id}`}>{book.title}</Link> / Chapters</p>
      <div className="d-head"><div><h1 className="d-title">Chapters</h1><p className="muted">{rows.length} chapter{rows.length === 1 ? '' : 's'} · {words.toLocaleString('en')} words{drafts ? ` · ${drafts} draft${drafts === 1 ? '' : 's'}` : ''}</p></div>
        <div className="row" style={{ gap: 10 }}>{drafts > 0 && <form action={publishAllChapters}><input type="hidden" name="book_id" value={id} /><button className="btn ghost">Publish all drafts</button></form>}<Link className="btn" href={`/desk/books/${id}/chapters/new`}>New chapter</Link></div></div>
      {sp.saved && <p className="form-msg ok">Done.</p>}
      {rows.length ? <div className="d-table scroll-x"><table><thead><tr><th>No.</th><th>Title</th><th>Words</th><th>Status</th><th /></tr></thead><tbody>
        {rows.map((c) => <tr key={c.id}><td>{c.number}</td><td><Link className="d-rowlink" href={`/desk/books/${id}/chapters/${c.id}`}>{c.title}</Link></td><td>{(c.word_count ?? 0).toLocaleString('en')}</td>
          <td><span className={`chip ${c.published ? 'ok' : ''}`}>{c.published ? 'Live' : 'Draft'}</span>{c.early_access_until && new Date(c.early_access_until) > new Date() ? <span className="chip warn">Members first · till {longDate(c.early_access_until)}</span> : null}</td>
          <td className="r"><Link className="btn small ghost" href={`/desk/books/${id}/chapters/${c.id}`}>Edit</Link></td></tr>)}
      </tbody></table></div> : <div className="empty"><p className="h3">No chapters yet.</p><p>Write the first one, or import your whole manuscript below.</p></div>}
      <section className="d-card"><h2 className="d-h2">Import a manuscript</h2><p className="muted">Everything arrives as drafts, so nothing goes live by accident.</p><ImportForm bookId={id} /></section>
    </>
  );
}

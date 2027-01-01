import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChapterForm } from '@/components/desk/ChapterForms';
import { ConfirmButton } from '@/components/desk/ConfirmButton';
import { deleteChapter } from '@/app/actions/desk';
import { supabaseServer } from '@/lib/supabase/server';
import { demoBody, demoChapters } from '@/lib/demo';

export const metadata = { title: 'Edit chapter' };

export default async function EditChapter({ params, searchParams }: { params: Promise<{ id: string; cid: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id, cid }, sp] = await Promise.all([params, searchParams]);
  const sb = await supabaseServer(), isNew = cid === 'new';
  let ch = { number: 1, title: '', published: false, early_access_until: null as string | null, id: undefined as string | undefined }, body = '';
  if (isNew) {
    const last = sb ? (await sb.from('chapters').select('number').eq('book_id', id).order('number', { ascending: false }).limit(1)).data?.[0]?.number : 0;
    ch = { ...ch, number: (last ?? 0) + 1 };
  } else if (sb) {
    const [c, b] = await Promise.all([sb.from('chapters').select('id, number, title, published, early_access_until').eq('id', cid).eq('book_id', id).maybeSingle(), sb.from('chapter_bodies').select('body').eq('chapter_id', cid).maybeSingle()]);
    if (!c.data) notFound(); ch = c.data; body = b.data?.body ?? '';
  } else { const d = demoChapters.find((x) => x.id === cid); if (!d) notFound(); ch = d; body = demoBody(d.title); }
  return (
    <>
      <p className="crumbs"><Link href="/desk/books">Books</Link> / <Link href={`/desk/books/${id}`}>Book</Link> / <Link href={`/desk/books/${id}/chapters`}>Chapters</Link> / {isNew ? 'New' : `No. ${ch.number}`}</p>
      <div className="d-head"><h1 className="d-title">{isNew ? 'New chapter' : ch.title}</h1></div>
      {sp.saved && <p className="form-msg ok" role="status">Saved.</p>}
      <ChapterForm bookId={id} ch={ch} body={body} />
      {!isNew && <form action={deleteChapter} className="d-danger"><input type="hidden" name="book_id" value={id} /><input type="hidden" name="_id" value={cid} /><ConfirmButton message="Delete this chapter for good?">Delete this chapter</ConfirmButton></form>}
    </>
  );
}

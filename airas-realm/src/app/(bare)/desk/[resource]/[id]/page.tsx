import Link from 'next/link';
import { notFound } from 'next/navigation';
import DeskForm from '@/components/desk/DeskForm';
import { ConfirmButton } from '@/components/desk/ConfirmButton';
import { FileManager, RelationsEditor, PinEditor } from '@/components/desk/Extras';
import { deleteRecord } from '@/app/actions/desk';
import { RESOURCES } from '@/lib/desk-config';
import { getBodyText, getMulti, getRefs, getRow } from '@/lib/desk-data';
import { supabaseServer } from '@/lib/supabase/server';

type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ saved?: string }> };
export async function generateMetadata({ params }: Props) { const r = RESOURCES[(await params).resource]; return { title: r ? `Edit ${r.single}` : 'Desk' }; }

export default async function Edit({ params, searchParams }: Props) {
  const [{ resource, id }, sp] = await Promise.all([params, searchParams]);
  const r = RESOURCES[resource];
  if (!r) notFound();
  const isNew = id === 'new';
  const [row, refs] = await Promise.all([isNew ? Promise.resolve(r.defaults ?? {}) : getRow(r, id), getRefs()]);
  if (!row) notFound();
  const [multi, body] = isNew ? [{}, ''] : await Promise.all([getMulti(r, id), getBodyText(r, id)]);
  const sb = await supabaseServer();
  const title = isNew ? `New ${r.single}` : String(row[r.titleField] ?? r.single);

  const files = !isNew && r.extras?.includes('files') && sb ? ((await sb.from('book_files').select('id, format, original_name, size_bytes').eq('book_id', id)).data ?? []) : [];
  const rels = !isNew && r.extras?.includes('relations') && sb ? ((await sb.from('character_relations').select('id, from_id, to_id, kind, label, note').or(`from_id.eq.${id},to_id.eq.${id}`)).data ?? []) : [];
  const pins = !isNew && r.extras?.includes('pins') && sb ? ((await sb.from('map_pins').select('*').eq('map_id', id)).data ?? []) : [];
  const chapterCount = !isNew && r.extras?.includes('chapters') && sb ? ((await sb.from('chapters').select('id', { count: 'exact', head: true }).eq('book_id', id)).count ?? 0) : 0;

  return (
    <>
      <p className="crumbs"><Link href={`/desk/${r.key}`}>{r.title}</Link> / {title}</p>
      <div className="d-head"><h1 className="d-title">{title}</h1>{!isNew && r.publicPath && row.slug ? <Link className="btn small ghost" href={r.publicPath({ slug: String(row.slug) })} target="_blank">View on site ↗</Link> : null}</div>
      {sp.saved && <p className="form-msg ok" role="status">Saved. The site is updated.</p>}
      <DeskForm resource={r.key} fields={r.fields} row={row} refs={refs} multi={multi} id={isNew ? undefined : id} body={body} bodyLabel={r.body?.label} />

      {!isNew && r.extras?.includes('chapters') && (
        <section className="d-card"><h2 className="d-h2">Chapters</h2><p className="muted">{chapterCount} chapter{chapterCount === 1 ? '' : 's'}. Write them one by one, or import your whole manuscript at once.</p><Link className="btn" href={`/desk/books/${id}/chapters`}>Manage chapters</Link></section>
      )}
      {!isNew && r.extras?.includes('files') && <section className="d-card"><h2 className="d-h2">Ebook files</h2><p className="muted">Readers who buy the book can download these. They are kept private, and every download is logged.</p><FileManager bookId={id} files={files as { id: string; format: 'pdf' | 'epub'; original_name: string | null; size_bytes: number | null }[]} /></section>}
      {!isNew && r.extras?.includes('relations') && <section className="d-card"><h2 className="d-h2">Relationships</h2><p className="muted">Family ties build the family tree. Parents sit above children, partners sit side by side.</p><RelationsEditor me={id} people={refs.characters.filter(([cid]) => cid !== id)} names={Object.fromEntries(refs.characters)} rels={rels as { id: string; from_id: string; to_id: string; kind: string; label: string | null; note: string | null }[]} /></section>}
      {!isNew && r.extras?.includes('pins') && <section className="d-card"><h2 className="d-h2">Pins</h2><p className="muted">Tap the map to place a pin, then tell its story.</p><PinEditor mapId={id} image={String(row.image_url ?? '')} pins={pins as never} people={refs.characters} books={refs.books} /></section>}

      {!isNew && <form action={deleteRecord} className="d-danger"><input type="hidden" name="_resource" value={r.key} /><input type="hidden" name="_id" value={id} /><ConfirmButton message={`Delete this ${r.single} for good? This cannot be undone.`}>Delete this {r.single}</ConfirmButton></form>}
    </>
  );
}

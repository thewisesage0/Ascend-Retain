import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RESOURCES } from '@/lib/desk-config';
import { listRows } from '@/lib/desk-data';
import { money, longDate } from '@/lib/format';

export async function generateMetadata({ params }: { params: Promise<{ resource: string }> }) { const r = RESOURCES[(await params).resource]; return { title: r?.title ?? 'Desk' }; }

export default async function List({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ deleted?: string }> }) {
  const [{ resource }, sp] = await Promise.all([params, searchParams]);
  const r = RESOURCES[resource];
  if (!r) notFound();
  const rows = await listRows(r);
  const cell = (row: Record<string, unknown>, c: (typeof r.cols)[number]) => {
    const v = row[c.name];
    if (c.kind === 'bool') return <span className={`chip ${v ? 'ok' : ''}`}>{v ? 'Yes' : 'No'}</span>;
    if (c.kind === 'status') return <span className={`chip ${v === 'published' ? 'ok' : v === 'preorder' ? 'warn' : ''}`}>{String(v)}</span>;
    if (c.kind === 'money') return v == null ? (row.price_usd != null ? money(row.price_usd as number, 'USD') : row.access === 'free' ? 'Free' : '—') : money(v as number, 'NGN');
    if (c.kind === 'date') return v ? longDate(String(v)) : '—';
    return v == null || v === '' ? '—' : String(v).replace(/_/g, ' ');
  };
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">{r.title}</h1><p className="muted">{r.blurb}</p></div><Link className="btn" href={`/desk/${r.key}/new`}>New {r.single}</Link></div>
      {sp.deleted && <p className="form-msg ok">Deleted.</p>}
      {rows.length ? (
        <div className="d-table scroll-x"><table><thead><tr>{r.cols.map((c) => <th key={c.name}>{c.label}</th>)}<th /></tr></thead><tbody>
          {rows.map((row) => <tr key={String(row.id)}>{r.cols.map((c, i) => <td key={c.name}>{i === 0 ? <Link className="d-rowlink" href={`/desk/${r.key}/${row.id}`}>{cell(row, c)}</Link> : cell(row, c)}</td>)}<td className="r"><Link className="btn small ghost" href={`/desk/${r.key}/${row.id}`}>Edit</Link></td></tr>)}
        </tbody></table></div>
      ) : <div className="empty"><p className="h3">Nothing here yet.</p><p>Start with your first {r.single}.</p><Link className="btn" href={`/desk/${r.key}/new`}>New {r.single}</Link></div>}
    </>
  );
}

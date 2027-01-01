import { setReviewStatus } from '@/app/actions/desk';
import Stars from '@/components/Stars';
import { supabaseServer } from '@/lib/supabase/server';
import { longDate } from '@/lib/format';

export const metadata = { title: 'Reviews' };
type Row = { id: string; rating: number; title: string | null; body: string | null; status: string; verified: boolean; created_at: string; books: { title: string } | null; members: { display_name: string } | null };

export default async function Reviews() {
  const sb = await supabaseServer();
  const rows = sb ? ((await sb.from('reviews').select('id, rating, title, body, status, verified, created_at, books(title), members(display_name)').order('created_at', { ascending: false }).limit(200)).data ?? []) as unknown as Row[] : [];
  const sorted = [...rows.filter((r) => r.status === 'pending'), ...rows.filter((r) => r.status !== 'pending')];
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Reviews</h1><p className="muted">Approve, hide or remove what readers say. Turn approval on or off in Settings.</p></div></div>
      {sorted.length ? <div className="stack" style={{ ['--gap' as string]: '12px' }}>{sorted.map((r) => (
        <article key={r.id} className="d-card">
          <div className="row" style={{ justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><div><Stars value={r.rating} /> <b>{r.title || 'Untitled review'}</b></div><span className={`chip ${r.status === 'approved' ? 'ok' : r.status === 'pending' ? 'warn' : ''}`}>{r.status}</span></div>
          <p className="muted small">{r.members?.display_name ?? 'A reader'} on {r.books?.title ?? 'a book'} · {longDate(r.created_at)}{r.verified ? ' · bought the book' : ''}</p>
          {r.body && <p style={{ marginBlock: '10px' }}>{r.body}</p>}
          <form action={setReviewStatus} className="row" style={{ gap: 8 }}><input type="hidden" name="_id" value={r.id} />
            {r.status !== 'approved' && <button className="btn small" name="status" value="approved">Approve</button>}{r.status !== 'hidden' && <button className="btn small ghost" name="status" value="hidden">Hide</button>}<button className="btn small danger" name="status" value="delete">Delete</button></form>
        </article>))}</div> : <div className="empty"><p className="h3">No reviews yet.</p></div>}
    </>
  );
}

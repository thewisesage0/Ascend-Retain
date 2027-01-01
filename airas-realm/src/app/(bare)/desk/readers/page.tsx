import { GrantForm } from '@/components/desk/Misc';
import { getRefs } from '@/lib/desk-data';
import { supabaseServer } from '@/lib/supabase/server';
import { longDate } from '@/lib/format';

export const metadata = { title: 'Readers' };

export default async function Readers() {
  const sb = await supabaseServer(), refs = await getRefs();
  const rows = sb ? ((await sb.from('profiles').select('id, email, role, created_at').order('created_at', { ascending: false }).limit(200)).data ?? []) : [];
  const counts = new Map<string, number>();
  if (sb) for (const e of (await sb.from('entitlements').select('user_id').limit(5000)).data ?? []) counts.set(e.user_id, (counts.get(e.user_id) ?? 0) + 1);
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Readers</h1><p className="muted">Everyone with an account. You can gift a book to a reader who has already signed up.</p></div></div>
      <section className="d-card"><h2 className="d-h2">Gift a book</h2><GrantForm books={refs.books} /></section>
      {rows.length ? <div className="d-table scroll-x"><table><thead><tr><th>Email</th><th>Joined</th><th>Books on shelf</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td>{r.email}{r.role === 'author' ? <span className="chip ok">You</span> : null}</td><td>{longDate(r.created_at)}</td><td>{counts.get(r.id) ?? 0}</td></tr>)}</tbody></table></div> : <div className="empty"><p className="h3">No readers yet.</p><p>They appear here as soon as someone signs up.</p></div>}
    </>
  );
}

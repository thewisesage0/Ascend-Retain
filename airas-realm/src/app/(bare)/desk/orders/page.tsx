import { supabaseServer } from '@/lib/supabase/server';
import { longDate, money, type Currency } from '@/lib/format';

export const metadata = { title: 'Orders' };

export default async function Orders() {
  const sb = await supabaseServer();
  const rows = sb ? ((await sb.from('orders').select('id, reference, email, kind, currency, amount, status, is_preorder, created_at, books(title), bundles(title)').order('created_at', { ascending: false }).limit(200)).data ?? []) as unknown as { id: string; reference: string; email: string; kind: string; currency: Currency; amount: number; status: string; is_preorder: boolean; created_at: string; books: { title: string } | null; bundles: { title: string } | null }[] : [];
  const paid = rows.filter((r) => r.status === 'paid');
  const total = (['NGN', 'USD'] as Currency[]).map((c) => ({ c, v: paid.filter((r) => r.currency === c).reduce((n, r) => n + r.amount, 0) })).filter((t) => t.v);
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Orders</h1><p className="muted">Every payment, confirmed by Paystack on its own.</p></div></div>
      <div className="d-stats"><div><span>Paid orders</span><b>{paid.length}</b></div>{total.map((t) => <div key={t.c}><span>Earned ({t.c})</span><b>{money(t.v, t.c)}</b></div>)}</div>
      {rows.length ? <div className="d-table scroll-x"><table><thead><tr><th>When</th><th>What</th><th>Reader</th><th>Amount</th><th>Status</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td>{longDate(r.created_at)}</td><td>{r.books?.title ?? r.bundles?.title ?? (r.kind === 'membership' ? 'Membership' : r.kind)}{r.is_preorder ? <span className="chip warn">Pre-order</span> : null}</td><td>{r.email}</td><td>{money(r.amount, r.currency)}</td><td><span className={`chip ${r.status === 'paid' ? 'ok' : ''}`}>{r.status}</span></td></tr>)}</tbody></table></div> : <div className="empty"><p className="h3">No orders yet.</p><p>Your first sale will show up here.</p></div>}
    </>
  );
}

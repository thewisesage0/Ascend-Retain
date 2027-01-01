import { BroadcastForm } from '@/components/desk/Misc';
import { serverFlags } from '@/lib/env';
import { supabaseServer } from '@/lib/supabase/server';
import { longDate } from '@/lib/format';

export const metadata = { title: 'Letters' };

export default async function Letters() {
  const sb = await supabaseServer(), f = serverFlags();
  const count = sb ? ((await sb.from('subscribers').select('id', { count: 'exact', head: true }).eq('status', 'confirmed')).count ?? 0) : 0;
  const past = sb ? ((await sb.from('broadcasts').select('id, subject, recipients, created_at').order('created_at', { ascending: false }).limit(20)).data ?? []) : [];
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Letters</h1><p className="muted">Write to everyone who joined your newsletter. {count} reader{count === 1 ? ' is' : 's are'} confirmed.</p></div></div>
      <section className="d-card"><h2 className="d-h2">New letter</h2><BroadcastForm count={count} ready={f.email && f.admin} /></section>
      {past.length > 0 && <section className="d-card"><h2 className="d-h2">Sent before</h2><ul className="d-list">{past.map((p) => <li key={p.id}><span><b>{p.subject}</b> <span className="muted small">{longDate(p.created_at)}</span></span><span className="muted small">{p.recipients} sent</span></li>)}</ul></section>}
    </>
  );
}

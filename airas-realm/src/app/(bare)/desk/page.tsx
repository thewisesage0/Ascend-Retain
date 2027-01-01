import Link from 'next/link';
import { Bars } from '@/components/desk/Charts';
import { getSettings } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import { money, type Currency } from '@/lib/format';

export const metadata = { title: 'Today' };
type Sales = { totals: { currency: Currency; orders: number; revenue: number }[] };
type Stats = { totals: { views: number; visitors: number }; daily: { day: string; views: number; visitors: number }[] };

export default async function Today() {
  const sb = await supabaseServer(), s = await getSettings();
  let stats: Stats | null = null, sales: Sales | null = null, n = { books: 0, live: 0, pending: 0, subs: 0, reports: 0, drafts: 0 };
  if (sb) {
    const [a, b, c1, c2, c3, c4, c5, c6] = await Promise.all([
      sb.rpc('analytics_overview', { p_days: 30 }), sb.rpc('sales_overview', { p_days: 30 }),
      sb.from('books').select('id', { count: 'exact', head: true }), sb.from('books').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      sb.from('reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending'), sb.from('subscribers').select('id', { count: 'exact', head: true }).eq('status', 'confirmed'),
      sb.from('chat_reports').select('id', { count: 'exact', head: true }), sb.from('chapters').select('id', { count: 'exact', head: true }).eq('published', false),
    ]);
    stats = a.data as Stats | null; sales = b.data as Sales | null;
    n = { books: c1.count ?? 0, live: c2.count ?? 0, pending: c3.count ?? 0, subs: c4.count ?? 0, reports: c5.count ?? 0, drafts: c6.count ?? 0 };
  }
  const hour = new Date().getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todo = [
    n.pending ? { t: `${n.pending} review${n.pending > 1 ? 's' : ''} waiting for you`, h: '/desk/reviews' } : null,
    n.reports ? { t: `${n.reports} chat report${n.reports > 1 ? 's' : ''} to look at`, h: '/desk/salon' } : null,
    n.drafts ? { t: `${n.drafts} chapter draft${n.drafts > 1 ? 's' : ''} not published yet`, h: '/desk/books' } : null,
    !n.books ? { t: 'Add your first book', h: '/desk/books/new' } : null,
  ].filter(Boolean) as { t: string; h: string }[];
  return (
    <>
      <div className="d-head"><div><p className="eyebrow"><b>¶</b> Today</p><h1 className="d-title">{hello}, {s.pen_name}.</h1><p className="muted">Here is how your realm is doing over the last 30 days.</p></div><Link className="btn" href="/desk/books/new">New book</Link></div>
      <div className="d-stats">
        <div><span>Visitors</span><b>{(stats?.totals.visitors ?? 0).toLocaleString('en')}</b></div>
        <div><span>Page views</span><b>{(stats?.totals.views ?? 0).toLocaleString('en')}</b></div>
        <div><span>Sales</span><b>{sales?.totals.length ? sales.totals.map((t) => money(t.revenue, t.currency)).join(' + ') : '—'}</b></div>
        <div><span>Letter readers</span><b>{n.subs.toLocaleString('en')}</b></div>
        <div><span>Books live</span><b>{n.live}<small> / {n.books}</small></b></div>
      </div>
      <section className="d-card"><h2 className="d-h2">Visitors each day</h2>{stats?.daily.length ? <Bars label="Visitors each day" data={stats.daily.map((d) => ({ k: d.day, v: d.views, v2: d.visitors }))} /> : <p className="muted">Numbers appear here once people visit the site.</p>}<p className="hint">Light bars are page views. Dark bars are people.</p></section>
      <section className="d-card"><h2 className="d-h2">For you today</h2>{todo.length ? <ul className="d-list">{todo.map((t) => <li key={t.t}><span>{t.t}</span><Link className="btn small ghost" href={t.h}>Open</Link></li>)}</ul> : <p className="muted">Nothing is waiting. Perhaps it is a good day to write.</p>}</section>
      <section className="d-card"><h2 className="d-h2">Quick ways in</h2><div className="d-quick">
        <Link href="/desk/books/new">Add a book</Link><Link href="/desk/characters/new">Add a character</Link><Link href="/desk/maps/new">Add a map</Link><Link href="/desk/vault/new">Add a bonus scene</Link><Link href="/desk/letters">Write a letter</Link><Link href="/desk/settings">Site settings</Link></div></section>
    </>
  );
}

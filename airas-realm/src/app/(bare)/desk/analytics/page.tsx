import { Bars, Ranked } from '@/components/desk/Charts';
import { supabaseServer } from '@/lib/supabase/server';
import { money, type Currency } from '@/lib/format';

export const metadata = { title: 'Analytics' };
type A = { totals: { views: number; visitors: number; sessions: number; avg_seconds: number }; reads: number; buy_clicks: number; shares: number; daily: { day: string; views: number; visitors: number }[]; monthly: { month: string; views: number; visitors: number }[]; top_pages: { path: string; views: number }[]; top_books: { title: string; views: number; reads?: number }[]; countries: { country: string; visitors: number }[]; referrers: { referrer: string; visits: number }[]; devices: { device: string; visitors: number }[] };
type S = { totals: { currency: Currency; orders: number; revenue: number }[]; daily: { day: string; currency: Currency; revenue: number }[]; by_book: { title: string; currency: Currency; orders: number; revenue: number }[] };
const names = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
const country = (c: string) => { try { return names?.of(c) ?? c; } catch { return c; } };

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = [7, 30, 90, 365].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const sb = await supabaseServer();
  const [a, s] = sb ? await Promise.all([sb.rpc('analytics_overview', { p_days: days }), sb.rpc('sales_overview', { p_days: days })]) : [{ data: null }, { data: null }];
  const A = a.data as A | null, S = s.data as S | null;
  const secs = A?.totals.avg_seconds ?? 0;
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Analytics</h1><p className="muted">Visitors, popular books and sales. Only you can see this.</p></div>
        <nav className="d-range" aria-label="Period">{[7, 30, 90, 365].map((d) => <a key={d} href={`?days=${d}`} aria-current={d === days}>{d === 365 ? '1 year' : `${d} days`}</a>)}</nav></div>
      {!A ? <div className="empty"><p className="h3">No numbers yet.</p><p>They appear once the database is connected and people visit.</p></div> : <>
        <div className="d-stats">
          <div><span>Visitors</span><b>{A.totals.visitors.toLocaleString('en')}</b></div><div><span>Page views</span><b>{A.totals.views.toLocaleString('en')}</b></div>
          <div><span>Time on site</span><b>{secs >= 60 ? `${Math.floor(secs / 60)}m ${secs % 60}s` : `${secs}s`}</b></div><div><span>Chapters opened</span><b>{A.reads.toLocaleString('en')}</b></div>
          <div><span>Buy clicks</span><b>{A.buy_clicks.toLocaleString('en')}</b></div><div><span>Shares</span><b>{A.shares.toLocaleString('en')}</b></div>
        </div>
        <section className="d-card"><h2 className="d-h2">Each day</h2><Bars label="Visitors each day" data={A.daily.map((d) => ({ k: d.day, v: d.views, v2: d.visitors }))} /><p className="hint">Light: page views. Dark: people.</p></section>
        <section className="d-card"><h2 className="d-h2">Each month</h2><Bars label="Visitors each month" data={A.monthly.map((d) => ({ k: d.month, v: d.views, v2: d.visitors }))} /></section>
        <div className="d-two">
          <section className="d-card"><h2 className="d-h2">Popular books</h2><Ranked rows={A.top_books.map((b) => ({ k: b.title, v: b.views }))} /></section>
          <section className="d-card"><h2 className="d-h2">Popular pages</h2><Ranked rows={A.top_pages.map((p) => ({ k: p.path, v: p.views }))} /></section>
          <section className="d-card"><h2 className="d-h2">Where readers are</h2><Ranked rows={A.countries.map((c) => ({ k: country(c.country), v: c.visitors }))} empty="Locations appear once the site is live on Vercel." /></section>
          <section className="d-card"><h2 className="d-h2">How they found you</h2><Ranked rows={A.referrers.map((r) => ({ k: r.referrer, v: r.visits }))} /></section>
          <section className="d-card"><h2 className="d-h2">Phone or computer</h2><Ranked rows={A.devices.map((d) => ({ k: d.device, v: d.visitors }))} /></section>
          <section className="d-card"><h2 className="d-h2">Sales by book</h2><Ranked rows={(S?.by_book ?? []).map((b) => ({ k: b.title, v: b.revenue, sub: `${money(b.revenue, b.currency)} · ${b.orders}` }))} empty="No sales in this period." /></section>
        </div></>}
    </>
  );
}

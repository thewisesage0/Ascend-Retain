import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import BuyButton from '@/components/BuyButton';
import { getPlans, getSettings, getShelf, getViewer } from '@/lib/data';
import { chooseCurrency, longDate, money, preferredCurrency, priceIn } from '@/lib/format';

export const metadata: Metadata = { title: 'The Inner Circle', description: 'Read new chapters first and unlock the vault with a membership.', alternates: { canonical: '/membership' } };

export default async function Membership() {
  const [plans, s, shelf, v, h] = await Promise.all([getPlans(), getSettings(), getShelf(), getViewer(), headers()]);
  const cur = preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency);
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Ch. 06</b> The inner circle</span>
        <h1 className="h1">Read it before<br />everyone else.</h1>
        <p className="lede">Early chapters, the whole vault and a seat in the members&rsquo; room. Cancel whenever you like.</p>
      </header>
      {!s.membership_enabled ? <div className="empty"><p className="h3">Memberships are not open yet.</p></div> : shelf.member ? (
        <div className="card stack"><span className="chip ok">You are in</span><p className="h3">Your {shelf.member.plan} membership runs until {longDate(shelf.member.until)}.</p><div className="row"><Link className="btn" href="/vault">Open the vault</Link><Link className="btn ghost" href="/account">Manage</Link></div></div>
      ) : plans.length ? (
        <div className="plan-grid">
          {plans.map((p) => {
            const c = chooseCurrency(p, cur), price = c ? priceIn(p, c) : null;
            return (
              <div key={p.id} className="plan-card">
                <span className="eyebrow"><b>{p.name}</b></span>
                <p className="plan-price">{c && price ? money(price, c) : 'Soon'}<small> / {p.interval === 'annually' ? 'year' : 'month'}</small></p>
                {p.description && <p className="muted">{p.description}</p>}
                <ul className="perks">{p.perks.map((x) => <li key={x}>{x}</li>)}</ul>
                {!v.user ? <Link className="btn" href="/login?next=/membership">Sign in to join</Link> : c ? <BuyButton kind="membership" id={p.id} currency={c} back="/membership" label="Join now" /> : null}
              </div>
            );
          })}
        </div>
      ) : <div className="empty"><p className="h3">Plans are being prepared.</p></div>}
    </div>
  );
}

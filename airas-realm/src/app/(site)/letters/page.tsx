import type { Metadata } from 'next';
import SubscribeForm from '@/components/SubscribeForm';
import { getAnnouncements, getSettings } from '@/lib/data';
import { longDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Letters', description: 'News of new books, chapters and releases, sent to your inbox.', alternates: { canonical: '/letters' } };

export default async function Letters() {
  const [s, notes] = await Promise.all([getSettings(), getAnnouncements(10)]);
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Chapter Seven</b> Letters</span>
        <h1 className="h1">A letter, when<br />there is news.</h1>
        <p className="lede">New books, new chapters, release days. Never spam. One tap to leave.</p>
      </header>
      <div className="card band stack" style={{ maxWidth: 620, marginInline: "auto" }}><SubscribeForm source="letters" dark={false} /><p className="small muted">{s.pen_name} sends these herself.</p></div>
      {notes.length > 0 && <section className="section"><span className="eyebrow">Recent news</span><div className="vault-list" style={{ marginTop: 16 }}>{notes.map((n) => <div key={n.id} className="vault-item" style={{ gridTemplateColumns: '1fr auto' }}><span className="stack" style={{ ['--gap' as string]: '4px' }}><span className="h3">{n.title}</span>{n.body && <span className="muted">{n.body}</span>}</span><span className="small muted">{longDate(n.created_at)}</span></div>)}</div></section>}
    </div>
  );
}

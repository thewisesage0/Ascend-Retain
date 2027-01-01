import type { Metadata } from 'next';
import Link from 'next/link';
import Img from '@/components/Img';
import { getBooks, getSettings, getShelf, getViewer, getVault } from '@/lib/data';
import { VAULT_LABEL } from '@/lib/labels';
import { excerpt, longDate, readingMinutes } from '@/lib/format';

export const metadata: Metadata = { title: 'The Vault', description: 'Bonus chapters, deleted scenes, short stories and early releases.', alternates: { canonical: '/vault' } };

export default async function Vault({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k = '' } = await searchParams;
  const [items, books, shelf, v, s] = await Promise.all([getVault(), getBooks(), getShelf(), getViewer(), getSettings()]);
  const list = items.filter((i) => !k || i.kind === k);
  return (
    <div className="wrap">
      <header className="page-head">
        <span className="eyebrow"><b>Chapter Four</b> The vault</span>
        <h1 className="h1">The drawer she<br />keeps locked.</h1>
        <p className="lede">Bonus chapters, deleted scenes, short stories and early looks. Some are free. Some are for the inner circle.</p>
        <div className="tabs"><Link className="tab" href="/vault" aria-current={!k}>All</Link>{Object.entries(VAULT_LABEL).map(([id, l]) => <Link key={id} className="tab" href={`/vault?k=${id}`} aria-current={k === id}>{l}</Link>)}</div>
      </header>
      {list.length ? (
        <div className="vault-list">
          {list.map((i) => {
            const bk = books.find((b) => b.id === i.book_id), locked = i.access === 'members' && !shelf.member && !v.isAuthor;
            return (
              <Link key={i.id} href={`/vault/${i.slug}`} className="vault-item">
                <span className="thumb">{i.cover_url ? <Img src={i.cover_url} alt="" sizes="120px" /> : bk?.cover_url ? <Img src={bk.cover_url} alt="" sizes="120px" /> : <b>¶</b>}</span>
                <span className="stack" style={{ ['--gap' as string]: '4px' }}>
                  <span className="eyebrow"><b>{VAULT_LABEL[i.kind]}</b>{bk && <span>{bk.title}</span>}</span>
                  <span className="h3">{i.title}</span>
                  {i.summary && <span className="muted small">{excerpt(i.summary, 140)}</span>}
                </span>
                <span className="meta">{locked ? <span className="chip warn">Members</span> : <span className="chip ok">{i.access === 'members' ? 'Yours' : 'Free'}</span>}<span className="small muted">{longDate(i.release_at)}{i.word_count > 0 && ` · ${readingMinutes(i.word_count)} min`}</span></span>
              </Link>
            );
          })}
        </div>
      ) : <div className="empty"><p className="h3">Nothing in the vault yet.</p><p>Check back soon.</p></div>}
      {s.membership_enabled && !shelf.member && <div className="card band row" style={{ justifyContent: 'space-between', marginTop: 48 }}><div><span className="eyebrow">Inner circle</span><p className="h3">Unlock every locked item, and read new chapters first.</p></div><Link className="btn" href="/membership">See membership</Link></div>}
    </div>
  );
}

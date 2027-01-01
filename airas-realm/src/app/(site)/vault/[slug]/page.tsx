import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from '@/components/Markdown';
import ShareButtons from '@/components/ShareButtons';
import { getBooks, getSettings, getShelf, getVault, getVaultBody, getViewer } from '@/lib/data';
import { VAULT_LABEL } from '@/lib/labels';
import { excerpt, longDate } from '@/lib/format';
import { siteUrl } from '@/lib/env';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const it = (await getVault()).find((x) => x.slug === slug);
  if (!it) return { title: 'Not found' };
  return { title: it.title, description: excerpt(it.summary, 158) || undefined, robots: it.access === 'public' ? undefined : { index: false }, alternates: { canonical: `/vault/${it.slug}` } };
}

export default async function VaultItem({ params }: Props) {
  const { slug } = await params;
  const [items, books, shelf, v, s] = await Promise.all([getVault(), getBooks(), getShelf(), getViewer(), getSettings()]);
  const it = items.find((x) => x.slug === slug);
  if (!it) notFound();
  const body = await getVaultBody(it.id);  // the database only returns it when she may read it
  const bk = books.find((b) => b.id === it.book_id);
  const back = `/vault/${it.slug}`;
  return (
    <div className="wrap narrow" style={{ paddingBlock: 'clamp(32px,6vw,80px)' }}>
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/vault">Vault</Link> / <span aria-current="page">{VAULT_LABEL[it.kind]}</span></nav>
      <span className="eyebrow" style={{ marginTop: 28 }}><b>{VAULT_LABEL[it.kind]}</b>{bk && <Link href={`/books/${bk.slug}`}>{bk.title}</Link>}<span>{longDate(it.release_at)}</span></span>
      <h1 className="h1" style={{ fontSize: 'clamp(36px,6vw,72px)', marginBlock: '14px 10px' }}>{it.title}</h1>
      {it.summary && <p className="lede">{it.summary}</p>}
      {body ? (
        <article className="prose serif-read dropcap" style={{ marginTop: 40 }}><Markdown>{body}</Markdown><div className="ornament">✦ ✦ ✦</div></article>
      ) : (
        <div className="card center stack" style={{ marginTop: 40, ['--gap' as string]: '14px' }}>
          <span className="eyebrow" style={{ justifyContent: 'center' }}><b>🔒</b> Locked</span>
          <p className="lede" style={{ marginInline: 'auto' }}>{it.access === 'members' ? 'This one is for the inner circle.' : 'Please sign in to read this.'}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            {!v.user ? <Link className="btn" href={`/login?next=${encodeURIComponent(back)}`}>Sign in</Link> : s.membership_enabled && !shelf.member ? <Link className="btn" href="/membership">Join the inner circle</Link> : null}
          </div>
        </div>
      )}
      <div style={{ marginTop: 40 }}><ShareButtons url={`${siteUrl()}${back}`} text={it.title} /></div>
    </div>
  );
}

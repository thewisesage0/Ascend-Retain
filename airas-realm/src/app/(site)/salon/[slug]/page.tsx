import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SalonChat from '@/components/SalonChat';
import { getRooms, getSettings, getShelf, getViewer } from '@/lib/data';
import { hasSupabase } from '@/lib/env';

type Props = { params: Promise<{ slug: string }> };
export const metadata: Metadata = { title: 'Salon room', robots: { index: false } };

export default async function Room({ params }: Props) {
  const { slug } = await params;
  const [rooms, s, v, shelf] = await Promise.all([getRooms(), getSettings(), getViewer(), getShelf()]);
  const r = rooms.find((x) => x.slug === slug);
  if (!r || !s.chat_enabled) notFound();
  const back = `/salon/${r.slug}`;
  const needMember = r.access === 'members' && !shelf.member && !v.isAuthor;
  const needBook = r.access === 'readers' && !!r.book_id && !shelf.owned.has(r.book_id) && !v.isAuthor;
  return (
    <div className="wrap narrow" style={{ paddingBlock: 'clamp(32px,6vw,72px)' }}>
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/salon">Salon</Link> / <span aria-current="page">{r.name}</span></nav>
      <h1 className="h1" style={{ fontSize: 'clamp(34px,5vw,60px)', marginBlock: '18px 8px' }}>{r.name}</h1>
      {r.description && <p className="lede">{r.description}</p>}
      {r.rules && <p className="note" style={{ marginBlock: '10px 24px' }}>house rules: {r.rules}</p>}
      {needMember ? <div className="card stack center"><p className="lede" style={{ marginInline: 'auto' }}>This room is for the inner circle.</p><Link className="btn" href="/membership">Join</Link></div>
        : needBook ? <div className="card stack center"><p className="lede" style={{ marginInline: 'auto' }}>This room is for readers of the book.</p><Link className="btn" href="/library">Find the book</Link></div>
        : <>
            <SalonChat roomId={r.id} userId={v.user?.id ?? null} live={hasSupabase} />
            {!v.user && <div className="card flat row" style={{ justifyContent: 'space-between', marginTop: 16 }}><span>Sign in to join the conversation.</span><Link className="btn small" href={`/login?next=${encodeURIComponent(back)}`}>Sign in</Link></div>}
          </>}
    </div>
  );
}

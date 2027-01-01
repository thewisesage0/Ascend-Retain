import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Img from '@/components/Img';
import JsonLd from '@/components/JsonLd';
import ShareButtons from '@/components/ShareButtons';
import { Cover } from '@/components/BookCard';
import Markdown from '@/components/Markdown';
import { getBooks, getCharacterLinks, getCharacters, getSettings, getShelf, getViewer } from '@/lib/data';
import { isRevealed } from '@/lib/reveal';
import { RELATION_BACK, RELATION_LABEL } from '@/lib/labels';
import { excerpt } from '@/lib/format';
import { siteUrl } from '@/lib/env';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [cast, s, shelf, v] = await Promise.all([getCharacters(), getSettings(), getShelf(), getViewer()]);
  const c = cast.find((x) => x.slug === slug);
  if (!c || !isRevealed(shelf.progress, c.reveal_book_id, c.reveal_chapter, v.isAuthor)) return { title: 'Character', robots: { index: false } };
  const d = excerpt(c.description || c.quote, 158) || `${c.name}, a character from the books of ${s.pen_name}.`;
  return { title: `${c.name}${c.epithet ? `, ${c.epithet}` : ''}`, description: d, alternates: { canonical: `/cast/${c.slug}` }, keywords: [c.name, s.pen_name], openGraph: { title: c.name, description: d, images: c.image_url ? [c.image_url] : undefined }, twitter: { card: 'summary_large_image' } };
}

export default async function Character({ params }: Props) {
  const { slug } = await params;
  const [cast, books, links, shelf, v, s] = await Promise.all([getCharacters(), getBooks(), getCharacterLinks(), getShelf(), getViewer(), getSettings()]);
  const c = cast.find((x) => x.slug === slug);
  if (!c) notFound();
  const open = (x: { reveal_book_id: string | null; reveal_chapter: number | null }) => isRevealed(shelf.progress, x.reveal_book_id, x.reveal_chapter, v.isAuthor);
  if (!open(c)) {
    const gate = books.find((b) => b.id === c.reveal_book_id);
    return (
      <div className="wrap narrow" style={{ paddingBlock: 'clamp(60px,12vw,160px)' }}>
        <div className="empty"><span className="eyebrow"><b>?</b> Hidden</span><h1 className="h2">Not yet.</h1><p className="lede">This character appears in chapter {c.reveal_chapter} of <em>{gate?.title ?? 'a book'}</em>. Keep reading and they will show up here.</p><Link className="btn" href={gate ? `/books/${gate.slug}` : '/cast'}>Go to the book</Link></div>
      </div>
    );
  }
  const byId = new Map(cast.map((x) => [x.id, x]));
  const rels = links.relations.flatMap((r) => {
    const out = r.from_id === c.id, other = byId.get(out ? r.to_id : r.from_id);
    return other && open(other) && (out || r.to_id === c.id) ? [{ r, other, label: out ? RELATION_LABEL[r.kind] : RELATION_BACK[r.kind] }] : [];
  });
  const appears = books.filter((b) => links.books.some((l) => l.character_id === c.id && l.book_id === b.id) || c.first_book_id === b.id);
  const url = `${siteUrl()}/cast/${c.slug}`;
  const color = c.accent_color || '#5a17ff';

  return (
    <div className="wrap" style={{ ['--a' as string]: color }}>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Thing', name: c.name, alternateName: c.epithet ?? undefined, description: excerpt(c.description, 300), image: c.image_url ?? undefined, url, subjectOf: appears.map((b) => ({ '@type': 'Book', name: b.title, url: `${siteUrl()}/books/${b.slug}` })) }} />
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/cast">Cast</Link> / <span aria-current="page">{c.name}</span></nav>
      <div className="char-hero">
        <div className="char-pic">{c.image_url ? <Img src={c.image_url} alt={c.name} sizes="(max-width: 860px) 90vw, 460px" priority /> : <b>{c.name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</div>
        <div className="stack" style={{ ['--gap' as string]: '22px' }}>
          <span className="eyebrow"><b>{c.role || 'Character'}</b>{c.epithet && <span>{c.epithet}</span>}</span>
          <h1 className="h1" style={{ fontSize: 'clamp(44px,8vw,110px)' }}>{c.name}</h1>
          {c.quote && <p className="char-quote">“{c.quote}”</p>}
          <dl className="kv">{c.age && <><dt>Age</dt><dd>{c.age}</dd></>}{c.origin && <><dt>From</dt><dd>{c.origin}</dd></>}</dl>
          {c.traits.length > 0 && <div className="row" style={{ gap: 6 }}>{c.traits.map((t) => <span key={t} className="chip">{t}</span>)}</div>}
          <ShareButtons url={url} text={`Meet ${c.name} from the books of ${s.pen_name}`} />
        </div>
      </div>

      <div className="char-body">
        {c.description && <section><h2 className="label">Who they are</h2><div className="prose"><Markdown>{c.description}</Markdown></div></section>}
        {c.personality && <section><h2 className="label">Personality</h2><div className="prose"><Markdown>{c.personality}</Markdown></div></section>}
        {c.abilities && <section><h2 className="label">Abilities</h2><div className="prose"><Markdown>{c.abilities}</Markdown></div></section>}
      </div>

      {c.gallery.length > 0 && <section className="section"><h2 className="label">Gallery</h2><div className="gallery">{c.gallery.map((g) => <div key={g}><Img src={g} alt={`${c.name}`} sizes="(max-width: 700px) 90vw, 400px" /></div>)}</div></section>}

      {rels.length > 0 && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow">Relationships</span><h2 className="h2">Ties that bind.</h2></div></div>
          <div className="rel-grid">{rels.map(({ r, other, label }) => (
            <Link key={r.id} href={`/cast/${other.slug}`} className="rel" style={{ ['--a' as string]: other.accent_color || '#5a17ff' }}>
              <span className="pic">{other.image_url ? <Img src={other.image_url} alt="" sizes="64px" /> : <b>{other.name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</span>
              <span><span className="label">{r.label || label}</span><br /><strong className="h3" style={{ fontSize: 18 }}>{other.name}</strong>{r.note && <><br /><span className="small muted">{r.note}</span></>}</span>
            </Link>))}</div>
        </section>
      )}

      {appears.length > 0 && <section className="section"><span className="eyebrow">Appears in</span><div className="row" style={{ gap: 22, marginTop: 20, alignItems: 'flex-start' }}>{appears.map((b) => <Link key={b.id} href={`/books/${b.slug}`} style={{ width: 150 }}><Cover book={b} sizes="150px" /></Link>)}</div></section>}
    </div>
  );
}

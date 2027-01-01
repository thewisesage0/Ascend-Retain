import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Img from '@/components/Img';
import JsonLd from '@/components/JsonLd';
import Markdown from '@/components/Markdown';
import FamilyTree from '@/components/FamilyTree';
import MapViewer from '@/components/MapViewer';
import ShareButtons from '@/components/ShareButtons';
import { Cover } from '@/components/BookCard';
import { getBooks, getCharacterLinks, getCharacters, getLore, getMaps, getPins, getSeries, getSeriesBySlug, getShelf, getViewer } from '@/lib/data';
import { isRevealed } from '@/lib/reveal';
import { LORE_LABEL } from '@/lib/labels';
import { excerpt } from '@/lib/format';
import { siteUrl } from '@/lib/env';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSeriesBySlug((await params).slug);
  if (!s) return { title: 'Not found' };
  const d = excerpt(s.description || s.tagline, 158) || `Characters, maps and world-building for ${s.title}.`;
  return { title: s.title, description: d, alternates: { canonical: `/worlds/${s.slug}` }, openGraph: { title: s.title, description: d, images: s.banner_url || s.cover_url ? [(s.banner_url || s.cover_url)!] : undefined } };
}

export default async function World({ params }: Props) {
  const { slug } = await params;
  const s = await getSeriesBySlug(slug);
  if (!s) notFound();
  const [all, books, cast, links, maps, pins, lore, shelf, v] = await Promise.all([getSeries(), getBooks(), getCharacters(), getCharacterLinks(), getMaps(), getPins(), getLore(), getShelf(), getViewer()]);
  const open = (x: { reveal_book_id: string | null; reveal_chapter: number | null }) => isRevealed(shelf.progress, x.reveal_book_id, x.reveal_chapter, v.isAuthor);
  // A universe gathers the books of its child series too.
  const ids = new Set([s.id, ...all.filter((x) => x.parent_id === s.id).map((x) => x.id)]);
  const mine = books.filter((b) => b.series_id && ids.has(b.series_id)).sort((a, b) => (a.series_order ?? 99) - (b.series_order ?? 99));
  const people = cast.filter((c) => open(c) && (mine.some((b) => b.id === c.first_book_id || links.books.some((l) => l.character_id === c.id && l.book_id === b.id))));
  const theMaps = maps.filter((m) => m.series_id && ids.has(m.series_id));
  const theLore = lore.filter((l) => (l.series_id ? ids.has(l.series_id) : false) && open(l));
  const byCat = Object.entries(theLore.reduce<Record<string, typeof theLore>>((m, l) => ((m[l.category] ??= []).push(l), m), {}));
  const children = all.filter((x) => x.parent_id === s.id);
  const url = `${siteUrl()}/worlds/${s.slug}`;
  const edges = links.relations.map((r) => ({ from: r.from_id, to: r.to_id, kind: r.kind }));

  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BookSeries', name: s.title, description: excerpt(s.description, 300), url, hasPart: mine.map((b) => ({ '@type': 'Book', name: b.title, url: `${siteUrl()}/books/${b.slug}` })) }} />
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/worlds">Atlas</Link> / <span aria-current="page">{s.title}</span></nav>
      <header className="page-head">
        <span className="eyebrow"><b>{s.kind === 'universe' ? 'Universe' : 'Series'}</b></span>
        <h1 className="h1">{s.title}</h1>
        {s.tagline && <p className="lede"><em>{s.tagline}</em></p>}
        <ShareButtons url={url} text={`${s.title}, a world by the author`} />
      </header>
      {s.description && <div className="prose narrow dropcap"><Markdown>{s.description}</Markdown></div>}

      {children.length > 0 && <section className="section"><span className="eyebrow">Inside this universe</span><div className="row" style={{ gap: 10, marginTop: 14 }}>{children.map((c) => <Link key={c.id} className="chip solid" href={`/worlds/${c.slug}`}>{c.title}</Link>)}</div></section>}

      {mine.length > 0 && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow">Reading order</span><h2 className="h2">The books.</h2></div></div>
          <ol className="series-order">{mine.map((b, i) => <li key={b.id}><Link href={`/books/${b.slug}`}><span className="no">{b.series_order ?? i + 1}</span><span style={{ width: 120, display: 'block' }}><Cover book={b} sizes="120px" /></span><span className="h3">{b.title}</span></Link></li>)}</ol>
        </section>
      )}

      {theMaps.length > 0 && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow">Cartography</span><h2 className="h2">The maps.</h2></div></div>
          <div className="stack" style={{ ['--gap' as string]: '56px' }}>
            {theMaps.map((m) => (
              <div key={m.id} className="stack">
                <h3 className="h3">{m.title}</h3>{m.description && <p className="muted">{m.description}</p>}
                <MapViewer title={m.title} image={m.image_url} pins={pins.filter((p) => p.map_id === m.id && open(p)).map((p) => ({ id: p.id, x: p.x, y: p.y, label: p.label, description: p.description, kind: p.kind, character: cast.find((c) => c.id === p.character_id && open(c)) ? { slug: cast.find((c) => c.id === p.character_id)!.slug, name: cast.find((c) => c.id === p.character_id)!.name } : null }))} />
              </div>
            ))}
          </div>
        </section>
      )}

      {people.length > 0 && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow">Family &amp; friends</span><h2 className="h2">Who is who.</h2></div></div>
          <FamilyTree people={people} edges={edges} />
          <div className="cast-strip" style={{ marginTop: 24 }}>{people.map((c) => (
            <Link key={c.id} href={`/cast/${c.slug}`} className="cast-chip" style={{ ['--a' as string]: c.accent_color || '#5a17ff' }}>
              <span className="pic">{c.image_url ? <Img src={c.image_url} alt={c.name} sizes="150px" /> : <b>{c.name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</span><span className="nm">{c.name}</span><span className="rl">{c.role ?? ''}</span>
            </Link>))}</div>
        </section>
      )}

      {byCat.length > 0 && (
        <section className="section">
          <div className="sec-head"><div className="txt"><span className="eyebrow">Field notes</span><h2 className="h2">World-building.</h2></div></div>
          <div className="stack" style={{ ['--gap' as string]: '40px' }}>
            {byCat.map(([cat, list]) => (
              <div key={cat}>
                <h3 className="label" style={{ marginBottom: 12 }}>{LORE_LABEL[cat] ?? cat}</h3>
                <div className={cat === 'timeline' ? 'timeline' : 'lore-grid'}>
                  {list.map((l) => (
                    <details key={l.id} className="lore"><summary><span className="h3" style={{ fontSize: 20 }}>{l.title}</span>{l.era && <span className="note">{l.era}</span>}</summary>
                      <div className="prose">{l.image_url && <div className="lore-img"><Img src={l.image_url} alt="" sizes="(max-width: 700px) 90vw, 600px" /></div>}{l.body && <Markdown>{l.body}</Markdown>}</div></details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

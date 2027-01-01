import type { Metadata } from 'next';
import Link from 'next/link';
import Img from '@/components/Img';
import JsonLd from '@/components/JsonLd';
import Markdown from '@/components/Markdown';
import { getSettings } from '@/lib/data';
import { siteUrl } from '@/lib/env';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: `About ${s.pen_name}`, description: `Meet ${s.pen_name}, the author behind ${s.site_title}.`, alternates: { canonical: '/about' } };
}

export default async function About() {
  const s = await getSettings();
  return (
    <div className="wrap">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Person', name: s.pen_name, url: `${siteUrl()}/about`, image: s.photo_url ?? undefined, description: s.bio ?? undefined, sameAs: Object.values(s.socials || {}).filter(Boolean) }} />
      <header className="page-head"><span className="eyebrow"><b>Chapter Eight</b> The author</span><h1 className="h1">{s.pen_name}.</h1></header>
      <div className="char-hero" style={{ alignItems: 'start' }}>
        <div className="char-pic">{s.photo_url ? <Img src={s.photo_url} alt={s.pen_name} sizes="(max-width: 860px) 90vw, 460px" priority /> : <b>{s.pen_name.replace(/^(the|a|an) /i, '').slice(0, 1)}</b>}</div>
        <div className="stack" style={{ ['--gap' as string]: '20px' }}>
          <div className="prose dropcap">{s.bio ? <Markdown>{s.bio}</Markdown> : <p>The author&rsquo;s story will be written here.</p>}</div>
          {Object.entries(s.socials || {}).filter(([, u]) => u).length > 0 && <div className="row" style={{ gap: 8 }}>{Object.entries(s.socials).filter(([, u]) => u).map(([k, u]) => <a key={k} className="chip" style={{ textTransform: 'capitalize' }} href={u} target="_blank" rel="noopener noreferrer me">{k}</a>)}</div>}
          <div className="row"><Link className="btn" href="/library">Read the books</Link><Link className="btn ghost" href="/contact">Write to her</Link></div>
        </div>
      </div>
    </div>
  );
}

import Link from 'next/link';
import SubscribeForm from './SubscribeForm';
import type { Settings } from '@/lib/types';

export default function SiteFooter({ s, preview }: { s: Settings; preview?: boolean }) {
  const socials = Object.entries(s.socials || {}).filter(([, v]) => v);
  return (
    <footer className="foot-site">
      <div className="wrap">
        <div className="letters">
          <div>
            <span className="eyebrow" style={{ color: '#b9a6ff' }}>Letters from the author</span>
            <h2 style={{ marginTop: 14 }}>New books, new chapters, first.</h2>
            <p>One email when something is ready. Never spam. Leave whenever you like.</p>
          </div>
          <SubscribeForm />
        </div>
        <div className="cols">
          <div><h3>Read</h3><ul><li><Link href="/library">Library</Link></li><li><Link href="/vault">The Vault</Link></li><li><Link href="/membership">Inner Circle</Link></li><li><Link href="/bookshelf">My bookshelf</Link></li></ul></div>
          <div><h3>Explore</h3><ul><li><Link href="/cast">Cast</Link></li><li><Link href="/worlds">Atlas</Link></li>{s.chat_enabled && <li><Link href="/salon">The Salon</Link></li>}{s.ai_enabled && <li><Link href="/ask">Ask the Realm</Link></li>}</ul></div>
          <div><h3>Author</h3><ul><li><Link href="/about">About</Link></li><li><Link href="/letters">Letters</Link></li><li><Link href="/contact">Contact</Link></li>{socials.map(([k, v]) => <li key={k}><a href={v} rel="noopener noreferrer me" target="_blank" style={{ textTransform: 'capitalize' }}>{k}</a></li>)}</ul></div>
          <div><h3>Small print</h3><ul><li><Link href="/privacy">Privacy</Link></li><li><Link href="/terms">Terms</Link></li></ul></div>
        </div>
        <div className="big" aria-hidden="true">{s.site_title}</div>
        <div className="colo">
          <span>© {new Date().getFullYear()} {s.pen_name}. All stories, characters and worlds belong to the author.</span>
          {preview && <span>Preview mode: you are looking at sample content.</span>}
          <span>Set in Zalando Sans, Newsreader &amp; Courier Prime. Printed in midnight ink.</span>
        </div>
      </div>
    </footer>
  );
}

'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Mark from './Mark';

type Props = { title: string; signedIn: boolean; isAuthor: boolean; name: string | null; avatar: string | null; chat: boolean; ai: boolean; membership: boolean; preview?: boolean };

export default function SiteHeader({ title, signedIn, isAuthor, name, avatar, chat, ai, membership, preview }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const home = path === '/';
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); document.documentElement.style.overflow = ''; };
  }, [open]);

  const links = [
    { href: '/library', label: 'Library', note: 'The books' },
    { href: '/cast', label: 'Cast', note: 'The people' },
    { href: '/worlds', label: 'Atlas', note: 'Maps & lore' },
    { href: '/vault', label: 'Vault', note: 'Extras' },
    ...(chat ? [{ href: '/salon', label: 'Salon', note: 'Chat' }] : []),
    { href: '/letters', label: 'Letters', note: 'News' },
    ...(ai ? [{ href: '/ask', label: 'Ask the Realm', note: 'AI guide' }] : []),
    ...(membership ? [{ href: '/membership', label: 'Inner Circle', note: 'Membership' }] : []),
    { href: '/about', label: 'About', note: 'The author' },
  ];
  const main = links.filter((l) => ['/library', '/cast', '/worlds', '/vault', '/salon', '/letters'].includes(l.href));
  const initials = (name || '?').trim().slice(0, 2).toUpperCase();

  return (
    <>
      <header className={`site-head${home ? ' is-home' : ''}`}>
        {preview && !home && <div className="demo-note"><b>Preview mode.</b> Sample content, until the database is connected.</div>}
        <div className="in">
          <Link href="/" className="brand" aria-label={`${title}, home`}><Mark size={44} /><span>{title}</span></Link>
          <nav aria-label="Main">
            {main.map((l) => <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? 'page' : undefined}>{l.label}</Link>)}
          </nav>
          <div className="tools">
            {isAuthor && <Link className="btn small" href="/desk">Writing Desk</Link>}
            {signedIn
              ? <Link href="/bookshelf" className="avatar" aria-label="My bookshelf">{avatar ? <img src={avatar} alt="" /> : initials}</Link>
              : <Link href="/login" className="btn small ghost" style={home ? { background: '#fff' } : undefined}>Sign in</Link>}
            <button className="menu-btn" aria-label="Open the contents" aria-expanded={open} onClick={() => setOpen(true)}><span /></button>
          </div>
        </div>
      </header>
      {open && (
        <div className="contents" role="dialog" aria-modal="true" aria-label="Contents">
          <div className="top">
            <span className="eyebrow" style={{ color: '#b9a6ff' }}>Contents</span>
            <button className="btn small light" onClick={() => setOpen(false)}>Close</button>
          </div>
          <ol>
            {links.map((l, i) => (
              <li key={l.href}><Link href={l.href}><small>{String(i + 1).padStart(2, '0')}</small>{l.label}<em>{l.note}</em></Link></li>
            ))}
          </ol>
          <div className="bottom">
            {signedIn ? <Link className="btn light" href="/bookshelf">My bookshelf</Link> : <><Link className="btn light" href="/login">Sign in</Link><Link className="btn ghost" style={{ color: '#fff', boxShadow: 'inset 0 0 0 1.5px #fff' }} href="/signup">Create account</Link></>}
            {isAuthor && <Link className="btn ghost" style={{ color: '#fff', boxShadow: 'inset 0 0 0 1.5px #fff' }} href="/desk">Writing Desk</Link>}
          </div>
        </div>
      )}
    </>
  );
}

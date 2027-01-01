'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { NAV } from '@/lib/desk-config';

export default function DeskNav({ pen }: { pen: string }) {
  const path = usePathname(), [open, setOpen] = useState(false);
  return (
    <>
      <header className="d-top">
        <button className="d-burger" aria-expanded={open} aria-controls="d-side" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        <Link href="/desk" className="d-brand">The Writing Desk</Link>
        <Link href="/" className="d-view" target="_blank">View site ↗</Link>
      </header>
      <aside id="d-side" className={`d-side${open ? ' open' : ''}`}>
        <Link href="/desk" className="d-logo" onClick={() => setOpen(false)}><span>¶</span><b>{pen}</b><small>writing desk</small></Link>
        <nav aria-label="Desk">
          <Link href="/desk" aria-current={path === '/desk'} onClick={() => setOpen(false)}>Today</Link>
          {NAV.map((g) => <div key={g.group}><p className="d-group">{g.group}</p>{g.items.map((i) => <Link key={i.href} href={i.href} aria-current={path.startsWith(i.href)} onClick={() => setOpen(false)}>{i.label}</Link>)}</div>)}
        </nav>
      </aside>
    </>
  );
}

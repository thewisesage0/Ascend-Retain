'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/** Counts a page view when you arrive, and how long you stayed when you leave. No cookies. */
export default function Track() {
  const path = usePathname();
  const started = useRef(0);
  const session = useRef('');

  useEffect(() => {
    if (navigator.doNotTrack === '1' || path.startsWith('/desk')) return;
    if (!session.current) session.current = (sessionStorage.getItem('aira_s') ?? (() => { const s = Math.random().toString(36).slice(2, 14); sessionStorage.setItem('aira_s', s); return s; })());
    started.current = Date.now();
    const first = !sessionStorage.getItem('aira_first');
    sessionStorage.setItem('aira_first', '1');
    const send = (body: object) => { const s = JSON.stringify(body); navigator.sendBeacon?.('/api/track', new Blob([s], { type: 'application/json' })) || fetch('/api/track', { method: 'POST', body: s, keepalive: true }); };
    send({ kind: 'view', path, ref: first ? document.referrer : '', session: session.current });
    const leave = () => { const secs = Math.round((Date.now() - started.current) / 1000); if (secs > 2) send({ kind: 'time', path, duration: secs }); started.current = Date.now(); };
    const onHide = () => { if (document.visibilityState === 'hidden') leave(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); leave(); };
  }, [path]);

  return null;
}

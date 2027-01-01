'use client';
import { useEffect, useRef, useState } from 'react';

const KEY = 'aira_ads';

/** Asks before any advertising script loads. Nothing from Google is requested until the reader says yes. */
export function Consent({ client }: { client: string | null }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (!client) return;
    const v = localStorage.getItem(KEY);
    if (v === 'yes') load(client); else if (v === null) setAsk(true);
  }, [client]);
  if (!ask || !client) return null;
  const choose = (yes: boolean) => { localStorage.setItem(KEY, yes ? 'yes' : 'no'); setAsk(false); if (yes) load(client); };
  return (
    <div className="consent" role="dialog" aria-label="Cookies and ads">
      <p>We show a few ads on free pages to keep this realm running. Google may use cookies to pick them. Reading pages and paid books never show ads.</p>
      <div className="row"><button className="btn small" onClick={() => choose(true)}>Allow ads</button><button className="btn small ghost" onClick={() => choose(false)}>No thanks</button></div>
    </div>
  );
}

function load(client: string) {
  if (document.getElementById('adsbygoogle-js')) return;
  const s = document.createElement('script');
  s.id = 'adsbygoogle-js'; s.async = true; s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(s);
  window.dispatchEvent(new Event('aira-ads'));
}

/** One ad slot. Draws nothing unless the reader agreed, ads are on, and a slot id is set. */
export function Ad({ client, slot }: { client: string | null; slot: string | null }) {
  const [on, setOn] = useState(false);
  const pushed = useRef(false);
  useEffect(() => {
    if (!client || !slot) return;
    const check = () => setOn(localStorage.getItem(KEY) === 'yes');
    check(); window.addEventListener('aira-ads', check); window.addEventListener('storage', check);
    return () => { window.removeEventListener('aira-ads', check); window.removeEventListener('storage', check); };
  }, [client, slot]);
  useEffect(() => {
    if (!on || pushed.current) return;
    pushed.current = true;
    try { ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle ||= []).push({}); } catch { /* blocked by the browser */ }
  }, [on]);
  if (!client || !slot || !on) return null;
  return (
    <aside aria-label="Advertisement">
      <p className="ad-label">Advertisement</p>
      <ins className="adsbygoogle ad" data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}

'use client';
import { useState } from 'react';
import { track } from '@/lib/track-client';

/** Share a page: the phone's own share sheet when there is one, and simple links otherwise. */
export default function ShareButtons({ url, text, label = 'Share' }: { url: string; text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const enc = encodeURIComponent;
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); track('share'); } catch { /* ignore */ } };
  return (
    <div className="share" role="group" aria-label={label}>
      {canShare && <button className="btn small ghost" onClick={async () => { try { await navigator.share({ url, text }); track('share'); } catch { /* cancelled */ } }}>{label}</button>}
      <a className="btn small ghost" href={`https://wa.me/?text=${enc(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => track('share')}>WhatsApp</a>
      <a className="btn small ghost" href={`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer" onClick={() => track('share')}>X</a>
      <a className="btn small ghost" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer" onClick={() => track('share')}>Facebook</a>
      <button className="btn small ghost" onClick={copy}>{done ? 'Copied ✓' : 'Copy link'}</button>
    </div>
  );
}

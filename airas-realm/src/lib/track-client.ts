'use client';

/** Tells our own analytics something happened. Fire and forget; it never blocks a reader. */
export function track(kind: 'buy_click' | 'share' | 'read' | 'signup', extra: { path?: string } = {}) {
  try {
    if (navigator.doNotTrack === '1') return;
    const body = JSON.stringify({ kind, path: extra.path ?? location.pathname });
    navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' })) || fetch('/api/track', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } });
  } catch { /* analytics must never break the page */ }
}

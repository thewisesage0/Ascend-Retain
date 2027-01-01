import { createHash } from 'node:crypto';

export const deviceFrom = (ua: string): 'mobile' | 'tablet' | 'desktop' =>
  /ipad|tablet|kindle|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)) ? 'tablet' : /mobi|iphone|ipod|android/i.test(ua) ? 'mobile' : 'desktop';

export const isBot = (ua: string) => !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|facebookexternalhit|whatsapp|curl|wget|python-requests|node-fetch/i.test(ua);

/** Only the website name of where a visit came from, never the full link. Our own site counts as no referrer. */
export function referrerHost(ref: string | null | undefined, ownHost: string): string | null {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '');
    return h === ownHost.replace(/^www\./, '') ? null : h.slice(0, 80);
  } catch { return null; }
}

/**
 * A private, daily visitor id: the same person on the same day counts once, but the id changes every day
 * and cannot be turned back into an address, so nobody can be followed across days.
 */
export const visitorId = (salt: string, day: string, ip: string, ua: string) =>
  createHash('sha256').update(`${salt}|${day}|${ip}|${ua}`).digest('hex').slice(0, 24);

/** Keep paths tidy: no query strings, no long junk. */
export const cleanPath = (p: string) => { const s = (p || '/').split('?')[0].split('#')[0]; return (s.startsWith('/') ? s : '/' + s).slice(0, 200); };

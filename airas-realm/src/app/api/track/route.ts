import { NextResponse, type NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { hasSupabase } from '@/lib/env';
import { cleanPath, deviceFrom, isBot, referrerHost, visitorId } from '@/lib/analytics-utils';

export const runtime = 'nodejs';

const KINDS = new Set(['view', 'read', 'buy_click', 'share', 'signup', 'time']);
const hits = new Map<string, number[]>();

/** Our own privacy-friendly visitor counting: no cookies, no personal data kept, a new anonymous id every day. */
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  if (!hasSupabase || !process.env.SUPABASE_SERVICE_ROLE_KEY) return done;
  const ua = req.headers.get('user-agent') || '';
  if (isBot(ua)) return done;
  let b: { kind?: string; path?: string; ref?: string; duration?: number; session?: string };
  try { b = await req.json(); } catch { return done; }
  const kind = KINDS.has(b.kind ?? '') ? (b.kind as string) : 'view';
  const path = cleanPath(String(b.path ?? '/'));
  if (path.startsWith('/desk') || path.startsWith('/api') || path.startsWith('/auth')) return done;

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const visitor = visitorId(process.env.ANALYTICS_SALT || 'aira', day, ip, ua);

  const now = Date.now(), recent = (hits.get(visitor) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 60) return done;
  hits.set(visitor, [...recent, now]);
  if (hits.size > 5000) hits.clear();

  const sb = supabaseAdmin();
  if (kind === 'time') {
    const secs = Math.max(0, Math.min(3600, Math.round(Number(b.duration) || 0)));
    const { data } = await sb.from('page_views').select('id').eq('visitor', visitor).eq('path', path).eq('kind', 'view').order('id', { ascending: false }).limit(1).maybeSingle();
    if (data?.id) await sb.from('page_views').update({ duration_s: secs }).eq('id', data.id);
    return done;
  }
  const m = path.match(/^\/(?:books|read)\/([a-z0-9-]+)/);
  const host = req.headers.get('host') || '';
  const city = req.headers.get('x-vercel-ip-city');
  await sb.from('page_views').insert({
    kind, path, book_slug: m?.[1] ?? null, referrer: referrerHost(b.ref, host), country: req.headers.get('x-vercel-ip-country') || null,
    city: city ? decodeURIComponent(city).slice(0, 60) : null, device: deviceFrom(ua), visitor, session: String(b.session || '').slice(0, 24) || null,
  });
  return done;
}

import 'server-only';
import { supabaseServer } from './supabase/server';
import { RESOURCES, type Resource } from './desk-config';
import * as demo from './demo';
import type { Refs } from '@/components/desk/DeskForm';

type Row = Record<string, unknown>;
const DEMO: Record<string, Row[]> = {
  books: demo.demoBooks as unknown as Row[], series: demo.demoSeries as unknown as Row[], characters: demo.demoCharacters as unknown as Row[], maps: demo.demoMaps as unknown as Row[],
  lore: demo.demoLore as unknown as Row[], vault: demo.demoVault as unknown as Row[], bundles: demo.demoBundles as unknown as Row[], plans: demo.demoPlans as unknown as Row[],
  rooms: demo.demoRooms as unknown as Row[], announcements: demo.demoAnnouncements as unknown as Row[],
};

export async function listRows(r: Resource): Promise<Row[]> {
  const sb = await supabaseServer();
  if (!sb) return DEMO[r.key] ?? [];
  let q = sb.from(r.table).select('*');
  for (const o of r.order.split(',')) { const [c, d] = o.split('.'); q = q.order(c, { ascending: d !== 'desc' }); }
  return ((await q.limit(500)).data ?? []) as Row[];
}

export async function getRow(r: Resource, id: string): Promise<Row | null> {
  const sb = await supabaseServer();
  if (!sb) return (DEMO[r.key] ?? []).find((x) => x.id === id) ?? null;
  return ((await sb.from(r.table).select('*').eq('id', id).maybeSingle()).data as Row | null) ?? null;
}

export async function getRefs(): Promise<Refs> {
  const sb = await supabaseServer();
  if (!sb) return { books: demo.demoBooks.map((b) => [b.id, b.title]), series: demo.demoSeries.map((s) => [s.id, s.title]), characters: demo.demoCharacters.map((c) => [c.id, c.name]) };
  const [b, s, c] = await Promise.all([sb.from('books').select('id, title').order('title'), sb.from('series').select('id, title').order('title'), sb.from('characters').select('id, name').order('name')]);
  return { books: (b.data ?? []).map((x) => [x.id, x.title]), series: (s.data ?? []).map((x) => [x.id, x.title]), characters: (c.data ?? []).map((x) => [x.id, x.name]) };
}

export async function getMulti(r: Resource, id: string): Promise<Record<string, string[]>> {
  const sb = await supabaseServer(); const out: Record<string, string[]> = {};
  if (!sb) return out;
  for (const f of r.fields) if (f.type === 'multi' && f.link) out[f.name] = ((await sb.from(f.link.table).select(f.link.other).eq(f.link.fk, id)).data ?? []).map((x) => String((x as unknown as Row)[f.link!.other]));
  return out;
}

export async function getBodyText(r: Resource, id: string): Promise<string> {
  const sb = await supabaseServer();
  if (!r.body || !sb) return r.body && !sb ? demo.demoBody('Sample') : '';
  return String(((await sb.from(r.body.table).select('body').eq(r.body.fk, id).maybeSingle()).data as Row | null)?.body ?? '');
}

export const resourceOr404 = (key: string) => RESOURCES[key] ?? null;

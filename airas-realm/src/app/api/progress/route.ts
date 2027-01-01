import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

/** Saves where a signed-in reader stopped. The database only accepts chapters they may actually read. */
export async function POST(req: NextRequest) {
  const sb = await supabaseServer();
  if (!sb) return new NextResponse(null, { status: 204 });
  let b: { book?: string; chapter?: string; pos?: number; done?: boolean };
  try { b = await req.json(); } catch { return new NextResponse(null, { status: 400 }); }
  if (!b.book || !b.chapter) return new NextResponse(null, { status: 400 });
  await sb.rpc('save_progress', { p_book: b.book, p_chapter: b.chapter, p_position: Math.max(0, Math.min(1, Number(b.pos) || 0)), p_finished: !!b.done });
  return new NextResponse(null, { status: 204 });
}

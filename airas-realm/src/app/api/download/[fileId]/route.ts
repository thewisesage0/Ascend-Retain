import { NextResponse, type NextRequest } from 'next/server';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import { serverFlags } from '@/lib/env';

/** Checks everything in the database (owner, released, daily limit), logs it, then hands out a link that works for one minute. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  const sb = await supabaseServer();
  if (!sb || !serverFlags().admin) return new NextResponse('Downloads switch on once the site is connected.', { status: 503 });
  const { data: claims } = await sb.auth.getClaims();
  if (!claims?.claims) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(req.nextUrl.pathname)}`, req.url));
  const { data, error } = await sb.rpc('request_download', { p_file: fileId });
  if (error || !data?.[0]) {
    const why = error?.message ?? '';
    const msg = /download_limit/.test(why) ? 'You have reached today\'s download limit. Please try again tomorrow.' : /not_owned/.test(why) ? 'This book is not on your shelf.' : /not_released/.test(why) ? 'This book is not released yet.' : /downloads_off/.test(why) ? 'Downloads are off for this book. You can read it on the site.' : 'We could not prepare that download.';
    return new NextResponse(msg, { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const f = data[0] as { storage_path: string; original_name: string | null; format: string; title: string };
  const name = `${f.title.replace(/[^\w\- ]+/g, '').trim() || 'book'}.${f.format}`;
  const { data: signed, error: e2 } = await supabaseAdmin().storage.from('ebooks').createSignedUrl(f.storage_path, 60, { download: name });
  if (e2 || !signed) return new NextResponse('The file could not be found.', { status: 404 });
  return NextResponse.redirect(signed.signedUrl);
}

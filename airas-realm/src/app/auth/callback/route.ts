import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { safeNext } from '@/lib/format';

/** The link in the confirmation or reset email lands here, trades its code for a sign-in and sends the reader on. */
export async function GET(req: NextRequest) {
  const url = new URL(req.url), code = url.searchParams.get('code'), next = safeNext(url.searchParams.get('next'));
  const sb = await supabaseServer();
  if (sb && code) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL('/login?error=link', url.origin));
}

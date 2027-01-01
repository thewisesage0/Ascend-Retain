import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { hasSupabase, SUPABASE_KEY, SUPABASE_URL } from '../env';

/** The signed-in reader's connection. Every request is checked by the database's own rules. Null while in demo mode. */
export const supabaseServer = cache(async (): Promise<SupabaseClient | null> => {
  if (!hasSupabase) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL!, SUPABASE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a page: the proxy refreshes the session */ } },
    },
  });
});

/** A connection with no sign-in: what the public sees. Safe for sitemaps and social cards. */
export const supabasePublic = cache((): SupabaseClient | null =>
  hasSupabase ? createClient(SUPABASE_URL!, SUPABASE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } }) : null);

/** Full access, bypassing the rules. Server only, used for payments, analytics and the newsletter. */
export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!hasSupabase || !key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');
  return createClient(SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

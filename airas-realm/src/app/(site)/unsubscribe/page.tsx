import type { Metadata } from 'next';
import Link from 'next/link';
import { hasSupabase, serverFlags } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false } };

export default async function Unsub({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  let ok = false;
  if (t && /^[0-9a-f-]{20,64}$/i.test(t) && hasSupabase && serverFlags().admin) {
    const { data } = await supabaseAdmin().from('subscribers').update({ status: 'unsubscribed' }).eq('token', t).select('id');
    ok = !!data?.length;
  }
  return <div className="wrap auth-wrap"><div className="card auth-card stack center"><h1 className="h2">{ok ? 'You are unsubscribed.' : 'That link did not work.'}</h1><p className="muted">{ok ? 'No more letters. We are sorry to see you go.' : 'If you still get emails, reply to one and we will remove you.'}</p><Link className="btn ghost" href="/">Back home</Link></div></div>;
}

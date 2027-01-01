import type { Metadata } from 'next';
import Link from 'next/link';
import { hasSupabase, serverFlags } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Confirm your email', robots: { index: false } };

export default async function Confirm({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  let ok = false;
  if (t && /^[0-9a-f-]{20,64}$/i.test(t) && hasSupabase && serverFlags().admin) {
    const { data } = await supabaseAdmin().from('subscribers').update({ status: 'confirmed', confirmed_at: new Date().toISOString() }).eq('token', t).neq('status', 'unsubscribed').select('id');
    ok = !!data?.length;
  }
  return (
    <div className="wrap auth-wrap"><div className="card auth-card stack center"><span className="eyebrow" style={{ justifyContent: 'center' }}><b>{ok ? '✓' : '?'}</b></span><h1 className="h2">{ok ? 'You are on the list.' : 'That link did not work.'}</h1><p className="muted">{ok ? 'Watch your inbox for news.' : 'It may be old. Sign up again and we will send a fresh one.'}</p><Link className="btn" href={ok ? '/library' : '/letters'}>{ok ? 'Browse the library' : 'Sign up again'}</Link></div></div>
  );
}

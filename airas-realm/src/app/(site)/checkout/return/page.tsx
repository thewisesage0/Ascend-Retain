import type { Metadata } from 'next';
import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/server';
import { getViewer } from '@/lib/data';
import { serverFlags } from '@/lib/env';
import * as paystack from '@/lib/paystack';

export const metadata: Metadata = { title: 'Payment', robots: { index: false } };

/** Where Paystack sends the reader back. We ask Paystack directly whether it was paid, then unlock. The webhook does the same, so whichever is first wins. */
export default async function Return({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string; back?: string }> }) {
  const sp = await searchParams;
  const ref = sp.reference || sp.trxref || '';
  const back = sp.back?.startsWith('/') && !sp.back.startsWith('//') ? sp.back : '/bookshelf';
  const viewer = await getViewer();
  let state: 'paid' | 'pending' | 'failed' = 'pending';
  if (ref && serverFlags().paystack && serverFlags().admin) {
    const sb = supabaseAdmin();
    const { data: order } = await sb.from('orders').select('user_id, status').eq('reference', ref).maybeSingle();
    if (!order || (viewer.user && order.user_id && order.user_id !== viewer.user.id)) state = 'failed';
    else if (order.status === 'paid') state = 'paid';
    else {
      const v = await paystack.verify(ref).catch(() => null);
      if (v?.status && v.data.status === 'success') {
        const { data } = await sb.rpc('fulfil_order', { p_reference: ref, p_amount: v.data.amount, p_currency: v.data.currency, p_payload: v.data });
        state = data === 'ok' || data === 'already' ? 'paid' : 'failed';
      } else if (v?.status && ['failed', 'abandoned', 'reversed'].includes(v.data.status)) state = 'failed';
    }
  }
  const copy = {
    paid: ['Payment received', 'Thank you! It is on your shelf now.'],
    pending: ['Still waiting for the bank', 'This can take a minute. Your book unlocks by itself as soon as the payment clears. You can safely leave this page.'],
    failed: ['The payment did not go through', 'No money was taken for this order. You can try again.'],
  }[state];
  return (
    <div className="wrap narrow" style={{ paddingBlock: 'clamp(60px, 12vw, 160px)' }}>
      <div className="stack center" style={{ ['--gap' as string]: '18px' }}>
        <span className="eyebrow"><b>{state === 'paid' ? '✓' : '…'}</b> Receipt</span>
        <h1 className="h2">{copy[0]}</h1>
        <p className="lede" style={{ marginInline: 'auto' }}>{copy[1]}</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn" href="/bookshelf">Go to my bookshelf</Link>
          <Link className="btn ghost" href={back}>{state === 'failed' ? 'Try again' : 'Back'}</Link>
        </div>
      </div>
    </div>
  );
}

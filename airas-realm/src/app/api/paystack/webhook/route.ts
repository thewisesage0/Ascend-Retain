import { NextResponse, type NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyPaystackSignature } from '@/lib/paystack-sig';

export const runtime = 'nodejs';

type Ev = { event: string; data: {
  reference?: string; amount?: number; currency?: string; status?: string; customer?: { email?: string; customer_code?: string };
  plan?: { plan_code?: string } | null; subscription_code?: string; next_payment_date?: string; subscription?: { subscription_code?: string; next_payment_date?: string };
} };

/** Paystack tells us, with a signed message, when a payment or subscription changes. Nothing here is trusted without the signature. */
export async function POST(req: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new NextResponse('not configured', { status: 503 });
  const raw = await req.text();
  if (!verifyPaystackSignature(raw, req.headers.get('x-paystack-signature'), secret)) return new NextResponse('bad signature', { status: 401 });

  let ev: Ev;
  try { ev = JSON.parse(raw); } catch { return new NextResponse('bad json', { status: 400 }); }
  const d = ev.data ?? {};
  const sb = supabaseAdmin();

  if (ev.event === 'charge.success' && d.reference) {
    const { data } = await sb.rpc('fulfil_order', { p_reference: d.reference, p_amount: d.amount ?? 0, p_currency: d.currency ?? '', p_payload: d });
    // A renewal charge has a reference we never made. Extend the membership the plan belongs to.
    if (data === 'unknown' && d.plan?.plan_code && d.customer?.email) {
      await sb.rpc('upsert_subscription', { p_email: d.customer.email, p_plan_code: d.plan.plan_code, p_sub_code: d.subscription_code ?? null, p_customer_code: d.customer.customer_code ?? null, p_status: 'active', p_period_end: new Date(Date.now() + 31 * 86_400_000).toISOString() });
    }
  } else if (['subscription.create', 'subscription.not_renew', 'subscription.disable', 'invoice.payment_failed'].includes(ev.event) && d.customer?.email) {
    const status = ev.event === 'subscription.create' ? 'active' : ev.event === 'invoice.payment_failed' ? 'past_due' : 'cancelled';
    const plan = d.plan?.plan_code;
    if (plan) await sb.rpc('upsert_subscription', { p_email: d.customer.email, p_plan_code: plan, p_sub_code: d.subscription_code ?? d.subscription?.subscription_code ?? null, p_customer_code: d.customer.customer_code ?? null, p_status: status, p_period_end: d.next_payment_date ?? d.subscription?.next_payment_date ?? null });
  }
  return NextResponse.json({ received: true });
}

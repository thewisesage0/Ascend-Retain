'use client';
import { useActionState } from 'react';
import { startCheckout } from '@/app/actions/reader';
import type { FormState } from '@/app/actions/public';
import { track } from '@/lib/track-client';

/** One button that starts a Paystack payment. The server reads the real price; this only says what to buy. */
export default function BuyButton({ kind, id, label, back, currency, ghost }: { kind: 'book' | 'bundle' | 'membership'; id: string; label: string; back: string; currency?: 'NGN' | 'USD'; ghost?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(startCheckout, null);
  return (
    <form action={action} onSubmit={() => track('buy_click')} style={{ display: 'grid', gap: 8 }}>
      <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} /><input type="hidden" name="back" value={back} />
      {currency && <input type="hidden" name="currency" value={currency} />}
      <button className={`btn${ghost ? ' ghost' : ''}`} disabled={pending}>{pending ? 'Opening payment…' : label}</button>
      {state && !state.ok && <p className="form-msg err" role="alert">{state.message}</p>}
    </form>
  );
}

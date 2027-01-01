'use client';
import { useActionState } from 'react';
import { subscribe, type FormState } from '@/app/actions/public';

export default function SubscribeForm({ source = 'footer', dark = true, cta = 'Join the letters' }: { source?: string; dark?: boolean; cta?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, null);
  return (
    <form action={action} className="sub-form" style={dark ? undefined : ({ ['--x' as string]: 0 })}>
      <input type="hidden" name="source" value={source} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
      <label className="sr" htmlFor={`em-${source}`}>Your email</label>
      <input id={`em-${source}`} type="email" name="email" required placeholder="Your email" autoComplete="email" />
      <button className={`btn${dark ? ' light' : ''}`} disabled={pending}>{pending ? 'Joining…' : cta}</button>
      {state && <p className="sub-msg" role="status">{state.message}</p>}
    </form>
  );
}

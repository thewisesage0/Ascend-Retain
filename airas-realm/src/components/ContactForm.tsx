'use client';
import { useActionState } from 'react';
import { contact, type FormState } from '@/app/actions/public';

export default function ContactForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(contact, null);
  return (
    <form action={action} className="stack" style={{ ['--gap' as string]: '16px' }}>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0 }} />
      <div className="field"><label htmlFor="c-n">Your name</label><input id="c-n" name="name" required maxLength={80} autoComplete="name" /></div>
      <div className="field"><label htmlFor="c-e">Your email</label><input id="c-e" type="email" name="email" required autoComplete="email" /></div>
      <div className="field"><label htmlFor="c-m">Message</label><textarea id="c-m" name="message" required rows={6} maxLength={4000} /></div>
      <button className="btn" disabled={pending}>{pending ? 'Sending…' : 'Send message'}</button>
      {state && <p className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</p>}
    </form>
  );
}

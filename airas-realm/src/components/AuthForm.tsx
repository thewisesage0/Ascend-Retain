'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { signIn, signUp, forgot, setPassword } from '@/app/actions/auth';
import type { FormState } from '@/app/actions/public';

const cfg = {
  login: { action: signIn, cta: 'Sign in', fields: ['email', 'password'] },
  signup: { action: signUp, cta: 'Create my account', fields: ['name', 'email', 'password'] },
  forgot: { action: forgot, cta: 'Send me a link', fields: ['email'] },
  password: { action: setPassword, cta: 'Save new password', fields: ['password'] },
} as const;

export default function AuthForm({ mode, next = '/bookshelf' }: { mode: keyof typeof cfg; next?: string }) {
  const c = cfg[mode];
  const [state, action, pending] = useActionState<FormState, FormData>(c.action as (s: FormState, f: FormData) => Promise<FormState>, null);
  return (
    <form action={action} className="stack" style={{ ['--gap' as string]: '16px' }}>
      <input type="hidden" name="next" value={next} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0 }} />
      {c.fields.includes('name' as never) && <div className="field"><label htmlFor="n">Your name</label><input id="n" name="name" required maxLength={40} autoComplete="given-name" /></div>}
      {c.fields.includes('email' as never) && <div className="field"><label htmlFor="e">Email</label><input id="e" type="email" name="email" required autoComplete="email" /></div>}
      {c.fields.includes('password' as never) && <div className="field"><label htmlFor="p">{mode === 'password' ? 'New password' : 'Password'}</label><input id="p" type="password" name="password" required minLength={mode === 'login' ? 1 : 8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />{mode !== 'login' && <span className="hint">At least 8 characters.</span>}</div>}
      <button className="btn" disabled={pending}>{pending ? 'One moment…' : c.cta}</button>
      {state && <p className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</p>}
      {mode === 'login' && <p className="small"><Link className="linkish" href="/forgot">Forgot your password?</Link></p>}
    </form>
  );
}

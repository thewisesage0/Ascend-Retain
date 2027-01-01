'use client';
import { useActionState } from 'react';
import { saveProfile } from '@/app/actions/reader';
import type { FormState } from '@/app/actions/public';

export default function ProfileForm({ name, avatar, emailUpdates, email }: { name: string; avatar: string; emailUpdates: boolean; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, null);
  return (
    <form action={action} className="stack" style={{ ['--gap' as string]: '16px' }}>
      <div className="field"><label htmlFor="em">Email</label><input id="em" value={email} readOnly disabled /></div>
      <div className="field"><label htmlFor="nm">Display name</label><input id="nm" name="name" defaultValue={name} required maxLength={40} /><span className="hint">Shown beside your reviews and chat messages.</span></div>
      <div className="field"><label htmlFor="av">Picture link (optional)</label><input id="av" name="avatar" type="url" defaultValue={avatar} placeholder="https://" /></div>
      <label className="check"><input type="checkbox" name="email_updates" defaultChecked={emailUpdates} /> Email me about new books and chapters</label>
      <button className="btn" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
      {state && <p className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</p>}
    </form>
  );
}

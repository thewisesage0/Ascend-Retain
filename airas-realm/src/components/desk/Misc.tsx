'use client';
import { useActionState } from 'react';
import { grantBook, sendBroadcast } from '@/app/actions/desk';

export function GrantForm({ books }: { books: [string, string][] }) {
  const [state, action, pending] = useActionState(grantBook, null);
  return (
    <form action={action} className="dform">
      <div className="dgrid">
        <div className="field half"><label htmlFor="g-email">Reader's email</label><input id="g-email" name="email" type="email" required autoComplete="off" /></div>
        <div className="field half"><label htmlFor="g-book">Gift this book</label><select id="g-book" name="book" required defaultValue="">{<option value="" disabled>Choose…</option>}{books.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select></div>
      </div>
      <div className="dbar"><button className="btn small" disabled={pending}>{pending ? 'Adding…' : 'Add to their shelf'}</button>{state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}</div>
    </form>
  );
}

export function BroadcastForm({ count, ready }: { count: number; ready: boolean }) {
  const [state, action, pending] = useActionState(sendBroadcast, null);
  return (
    <form action={action} className="dform" onSubmit={(e) => { const m = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value; if (m === 'all' && !confirm(`Send this letter to ${count} reader${count === 1 ? '' : 's'} now? It cannot be taken back.`)) e.preventDefault(); }}>
      <div className="dgrid">
        <div className="field"><label htmlFor="b-sub">Subject</label><input id="b-sub" name="subject" required maxLength={150} /></div>
        <div className="field"><label htmlFor="b-body">Your letter</label><textarea id="b-body" name="body" rows={12} required className="manuscript" /><span className="hint">Blank lines make paragraphs. **bold** and *italic* work. An unsubscribe link is added for you.</span></div>
      </div>
      {!ready && <p className="form-msg err">Email is not connected yet. Add the Resend key (see the setup guide), then letters can be sent.</p>}
      <div className="dbar">
        <button className="btn ghost" name="mode" value="test" disabled={pending || !ready}>Send me a test</button>
        <button className="btn" name="mode" value="all" disabled={pending || !ready || !count}>{pending ? 'Sending…' : `Send to ${count} reader${count === 1 ? '' : 's'}`}</button>
        {state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}
      </div>
    </form>
  );
}

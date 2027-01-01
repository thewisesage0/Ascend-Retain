'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';

type Msg = { role: 'user' | 'assistant'; content: string; sources?: string[] };
const IDEAS = ['Who is the captain?', 'Tell me about the White Serpent.', 'Where does the story begin?'];

/** The Realm Keeper: asks the server, shows the answer as it is written. */
export default function AskRealm({ signedIn, guestOk }: { signedIn: boolean; guestOk: boolean }) {
  const [log, setLog] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);

  async function ask(text: string) {
    if (busy || text.trim().length < 2) return;
    setErr(''); setBusy(true); setQ('');
    const history = log.map(({ role, content }) => ({ role, content }));
    setLog((l) => [...l, { role: 'user', content: text }, { role: 'assistant', content: '' }]);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text, history }) });
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'The guide could not answer just now.'); }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n'); buf = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const m = JSON.parse(line);
          if (m.t) setLog((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, content: x.content + m.t } : x)));
          if (m.sources) setLog((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, sources: m.sources } : x)));
          if (m.error) throw new Error(m.error);
        }
        end.current?.scrollIntoView({ block: 'nearest' });
      }
    } catch (e) {
      setLog((l) => l.filter((x, i) => !(i === l.length - 1 && !x.content)));
      setErr(e instanceof Error ? e.message : 'Something went wrong.');
    } finally { setBusy(false); }
  }

  if (!signedIn && !guestOk) return <div className="card stack center"><p className="lede" style={{ marginInline: 'auto' }}>Sign in to ask the Realm Keeper.</p><Link className="btn" href="/login?next=/ask">Sign in</Link></div>;
  return (
    <div className="ask">
      <div className="ask-log" aria-live="polite">
        {log.length === 0 && <div className="stack" style={{ ['--gap' as string]: '12px' }}><p className="note">try asking…</p><div className="row" style={{ gap: 8 }}>{IDEAS.map((i) => <button key={i} className="chip" onClick={() => ask(i)}>{i}</button>)}</div></div>}
        {log.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.content ? <p>{m.content}</p> : <p className="dots" aria-label="The guide is thinking"><i /><i /><i /></p>}
            {m.sources && m.sources.length > 0 && <p className="small muted">From: {m.sources.join(' · ')}</p>}
          </div>
        ))}
        <div ref={end} />
      </div>
      {err && <p className="form-msg err" role="alert">{err}</p>}
      <form className="ask-form" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <label className="sr" htmlFor="ask-q">Your question</label>
        <input id="ask-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Ask about a character, a place, a secret…" autoComplete="off" />
        <button className="btn" disabled={busy || q.trim().length < 2}>{busy ? '…' : 'Ask'}</button>
      </form>
      <p className="small muted">An AI guide. It only knows what you have already read, so it will never spoil the story. It can make mistakes.</p>
    </div>
  );
}

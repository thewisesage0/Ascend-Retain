'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { longDate } from '@/lib/format';

type Msg = { id: number; user_id: string; body: string; spoiler: boolean; deleted: boolean; created_at: string; members?: { display_name: string | null; avatar_url: string | null } | null };
const SEL = 'id, user_id, body, spoiler, deleted, created_at, members(display_name, avatar_url)';

/** A live room. Everything the reader can see or do is decided by the database's own rules. */
export default function SalonChat({ roomId, userId, live }: { roomId: string; userId: string | null; live: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const names = useRef(new Map<string, Msg['members']>());

  const remember = (m: Msg) => { if (m.members) names.current.set(m.user_id, m.members); };
  const add = useCallback((m: Msg) => setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m].slice(-200))), []);

  useEffect(() => {
    if (!live) return;
    const sb = supabaseBrowser();
    let dead = false;
    sb.from('chat_messages').select(SEL).eq('room_id', roomId).eq('deleted', false).order('id', { ascending: false }).limit(60)
      .then(({ data }) => { if (dead || !data) return; const l = (data as unknown as Msg[]).reverse(); l.forEach(remember); setMsgs(l); });
    const ch = sb.channel(`room-${roomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}` }, async (p) => {
        const m = p.new as Msg;
        if (!names.current.has(m.user_id)) { const { data } = await sb.from('members').select('display_name, avatar_url').eq('id', m.user_id).maybeSingle(); names.current.set(m.user_id, data); }
        add({ ...m, members: names.current.get(m.user_id) ?? null });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}` }, (p) => { const m = p.new as Msg; if (m.deleted) setMsgs((l) => l.filter((x) => x.id !== m.id)); })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'chat_messages' }, (p) => setMsgs((l) => l.filter((x) => x.id !== (p.old as { id: number }).id)))
      .subscribe();
    return () => { dead = true; sb.removeChannel(ch); };
  }, [roomId, live, add]);

  useEffect(() => { const b = box.current; if (b && b.scrollHeight - b.scrollTop - b.clientHeight < 160) b.scrollTop = b.scrollHeight; }, [msgs]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [live]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy || !userId) return;
    setBusy(true); setNote('');
    const { error } = await supabaseBrowser().from('chat_messages').insert({ room_id: roomId, user_id: userId, body: body.slice(0, 1000), spoiler });
    setBusy(false);
    if (error) setNote(/banned/i.test(error.message) ? 'You have been muted in the Salon.' : /too fast|slow/i.test(error.message) ? 'Slow down a little.' : 'Your message could not be sent.');
    else { setText(''); setSpoiler(false); }
  }
  async function report(id: number) {
    const { error } = await supabaseBrowser().from('chat_reports').insert({ message_id: id, user_id: userId, reason: 'reported by reader' });
    setNote(error ? 'You already reported that one. Thank you.' : 'Thank you. The author will look at it.');
  }
  async function remove(id: number) { await supabaseBrowser().from('chat_messages').delete().eq('id', id); setMsgs((l) => l.filter((x) => x.id !== id)); }

  if (!live) return <p className="note">The Salon opens once the site is connected to its database.</p>;
  return (
    <div className="salon">
      <div className="salon-log" ref={box} aria-live="polite" aria-label="Messages">
        {msgs.length === 0 && <p className="note">It is quiet in here. Say hello.</p>}
        {msgs.map((m) => {
          const mine = m.user_id === userId, hidden = m.spoiler && !open.has(m.id);
          return (
            <div key={m.id} className={`msg${mine ? ' mine' : ''}`}>
              <span className="who">{m.members?.display_name ?? 'A reader'} <small>{new Date(m.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {longDate(m.created_at)}</small></span>
              {hidden ? <button className="spoil" onClick={() => setOpen(new Set(open).add(m.id))}>Spoiler. Tap to reveal</button> : <p>{m.body}</p>}
              {userId && <span className="acts">{mine ? <button onClick={() => remove(m.id)}>Delete</button> : <button onClick={() => report(m.id)}>Report</button>}</span>}
            </div>
          );
        })}
      </div>
      {note && <p className="small muted" role="status">{note}</p>}
      {userId ? (
        <form className="salon-form" onSubmit={send}>
          <label className="sr" htmlFor="salon-t">Message</label>
          <input id="salon-t" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a message…" autoComplete="off" />
          <label className="check small"><input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} /> Spoiler</label>
          <button className="btn" disabled={busy || !text.trim()}>Send</button>
        </form>
      ) : null}
    </div>
  );
}

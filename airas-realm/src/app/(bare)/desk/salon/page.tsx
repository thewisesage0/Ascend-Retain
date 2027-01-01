import { moderate } from '@/app/actions/desk';
import { ConfirmButton } from '@/components/desk/ConfirmButton';
import { supabaseServer } from '@/lib/supabase/server';
import { longDate } from '@/lib/format';

export const metadata = { title: 'Salon reports' };
type Msg = { id: number; user_id: string; body: string; created_at: string; deleted: boolean; members: { display_name: string } | null; chat_rooms: { name: string } | null };

export default async function SalonDesk() {
  const sb = await supabaseServer();
  const [reports, recent, bans] = sb ? await Promise.all([
    sb.from('chat_reports').select('id, reason, created_at, chat_messages(id, user_id, body, deleted, members(display_name), chat_rooms(name))').order('created_at', { ascending: false }).limit(50),
    sb.from('chat_messages').select('id, user_id, body, created_at, deleted, members(display_name), chat_rooms(name)').order('id', { ascending: false }).limit(40),
    sb.from('chat_bans').select('user_id, reason, created_at, members(display_name)'),
  ]) : [null, null, null];
  const rep = (reports?.data ?? []) as unknown as { id: string; reason: string | null; created_at: string; chat_messages: Msg | null }[];
  const msgs = (recent?.data ?? []) as unknown as Msg[];
  const banned = (bans?.data ?? []) as unknown as { user_id: string; members: { display_name: string } | null }[];
  return (
    <>
      <div className="d-head"><div><h1 className="d-title">Salon reports</h1><p className="muted">Look after your chat rooms. Hide a message, or mute someone who breaks the house rules.</p></div></div>
      <section className="d-card"><h2 className="d-h2">Reported by readers</h2>
        {rep.length ? <ul className="d-list">{rep.map((r) => r.chat_messages && (
          <li key={r.id} className="col"><span><b>{r.chat_messages.members?.display_name ?? 'A reader'}</b> in {r.chat_messages.chat_rooms?.name ?? 'a room'}: “{r.chat_messages.body}”{r.reason ? <em className="muted"> · reason: {r.reason}</em> : null}</span>
            <form action={moderate} className="row" style={{ gap: 8 }}><input type="hidden" name="report_id" value={r.id} /><input type="hidden" name="message_id" value={r.chat_messages.id} /><input type="hidden" name="user_id" value={r.chat_messages.user_id} />
              <button className="btn small" name="act" value="hide">Hide message</button><ConfirmButton message="Mute this reader in every room?" className="btn small danger" name="act" value="ban">Mute reader</ConfirmButton><button className="btn small ghost" name="act" value="dismiss">Dismiss</button></form></li>))}</ul> : <p className="muted">No reports. The rooms are calm.</p>}
      </section>
      <section className="d-card"><h2 className="d-h2">Latest messages</h2>
        {msgs.length ? <ul className="d-list">{msgs.map((m) => <li key={m.id} className="col"><span className={m.deleted ? 'muted' : ''}><b>{m.members?.display_name ?? 'A reader'}</b> <span className="muted small">{m.chat_rooms?.name} · {longDate(m.created_at)}</span><br />{m.deleted ? 'Hidden' : m.body}</span>
          {!m.deleted && <form action={moderate}><input type="hidden" name="message_id" value={m.id} /><input type="hidden" name="user_id" value={m.user_id} /><button className="btn small ghost" name="act" value="hide">Hide</button></form>}</li>)}</ul> : <p className="muted">No messages yet.</p>}
      </section>
      {banned.length > 0 && <section className="d-card"><h2 className="d-h2">Muted readers</h2><ul className="d-list">{banned.map((b) => <li key={b.user_id}><span>{b.members?.display_name ?? 'A reader'}</span><form action={moderate}><input type="hidden" name="user_id" value={b.user_id} /><button className="btn small ghost" name="act" value="unban">Unmute</button></form></li>)}</ul></section>}
    </>
  );
}

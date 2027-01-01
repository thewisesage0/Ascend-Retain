'use client';
import { useActionState, useRef, useState, useTransition } from 'react';
import { addRelation, deleteFile, deletePin, registerFile, removeRelation, savePin } from '@/app/actions/desk';
import { uploadEbook } from '@/lib/upload';
import { RELATION_BACK, RELATION_LABEL } from '@/lib/labels';
import { PIN_LABEL } from '@/lib/labels';
import type { RelationKind } from '@/lib/types';
import { ConfirmButton } from './ConfirmButton';

const size = (n: number | null) => (n ? (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`) : '');

/* ---------- Ebook files ---------- */
type FileRow = { id: string; format: 'pdf' | 'epub'; original_name: string | null; size_bytes: number | null };
export function FileManager({ bookId, files }: { bookId: string; files: FileRow[] }) {
  const [busy, setBusy] = useState<string>(''), [msg, setMsg] = useState(''), [, start] = useTransition();
  async function up(format: 'pdf' | 'epub', f?: File) {
    if (!f) return; setBusy(format); setMsg('');
    try {
      const path = await uploadEbook(bookId, format, f);
      const fd = new FormData(); fd.set('book_id', bookId); fd.set('format', format); fd.set('path', path); fd.set('name', f.name); fd.set('size', String(f.size));
      const r = await registerFile(fd); setMsg(r?.message ?? 'Saved.');
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Upload failed.'); }
    setBusy('');
  }
  return (
    <div className="stack" style={{ ['--gap' as string]: '12px' }}>
      {(['pdf', 'epub'] as const).map((fmt) => {
        const cur = files.find((x) => x.format === fmt);
        return (
          <div key={fmt} className="d-file">
            <div><b>{fmt.toUpperCase()}</b><span className="muted small">{cur ? ` ${cur.original_name ?? ''} ${size(cur.size_bytes)}` : ' not uploaded yet'}</span></div>
            <div className="row" style={{ gap: 8 }}>
              <label className="btn small ghost" style={{ cursor: 'pointer' }}>{busy === fmt ? 'Uploading…' : cur ? 'Replace' : 'Upload'}<input type="file" hidden accept={fmt === 'pdf' ? 'application/pdf,.pdf' : 'application/epub+zip,.epub'} disabled={!!busy} onChange={(e) => up(fmt, e.target.files?.[0])} /></label>
              {cur && <form action={(fd) => start(() => deleteFile(fd))}><input type="hidden" name="_id" value={cur.id} /><ConfirmButton message={`Remove the ${fmt.toUpperCase()} file? Readers will no longer be able to download it.`} className="btn small ghost">Remove</ConfirmButton></form>}
            </div>
          </div>
        );
      })}
      {msg && <span className="form-msg" role="status">{msg}</span>}
      <p className="hint">Up to 100 MB each. Remember to switch on “Let readers download” in the book details above.</p>
    </div>
  );
}

/* ---------- Relationships ---------- */
type Rel = { id: string; from_id: string; to_id: string; kind: string; label: string | null; note: string | null };
export function RelationsEditor({ me, people, names, rels }: { me: string; people: [string, string][]; names: Record<string, string>; rels: Rel[] }) {
  const [state, action, pending] = useActionState(addRelation, null);
  const [, start] = useTransition();
  const kinds = Object.keys(RELATION_LABEL) as RelationKind[];
  return (
    <div className="stack" style={{ ['--gap' as string]: '14px' }}>
      {rels.length ? <ul className="d-list">{rels.map((r) => {
        const mine = r.from_id === me, other = mine ? r.to_id : r.from_id;
        const phrase = (mine ? RELATION_LABEL : RELATION_BACK)[r.kind as RelationKind] ?? r.kind;
        return <li key={r.id}><span><b>{phrase}</b> {names[other] ?? 'Unknown'}{r.label ? <em className="muted"> · {r.label}</em> : null}</span>
          <form action={(fd) => start(() => removeRelation(fd))}><input type="hidden" name="_id" value={r.id} /><input type="hidden" name="me" value={me} /><button className="linkish small" aria-label={`Remove tie with ${names[other]}`}>Remove</button></form></li>;
      })}</ul> : <p className="muted">No ties yet.</p>}
      {people.length ? (
        <form action={action} className="d-inline">
          <input type="hidden" name="me" value={me} />
          <div className="field"><label htmlFor="rel-dir">This character is…</label>
            <select id="rel-dir" name="dir" defaultValue="from"><option value="from">…the one who is (parent of, mentor of…)</option><option value="to">…the other side (child of, student of…)</option></select></div>
          <div className="field"><label htmlFor="rel-kind">Tie</label><select id="rel-kind" name="kind" defaultValue="friend">{kinds.map((k) => <option key={k} value={k}>{RELATION_LABEL[k]}</option>)}</select></div>
          <div className="field"><label htmlFor="rel-other">With</label><select id="rel-other" name="other" defaultValue="">{<option value="" disabled>Choose…</option>}{people.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></div>
          <div className="field"><label htmlFor="rel-label">Short note (optional)</label><input id="rel-label" name="label" placeholder="Secret lovers" /></div>
          <div className="dbar"><button className="btn small" disabled={pending}>{pending ? 'Adding…' : 'Add tie'}</button>{state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}</div>
        </form>
      ) : <p className="muted">Add more characters to link them together.</p>}
    </div>
  );
}

/* ---------- Map pins ---------- */
type Pin = { id: string; x: number; y: number; label: string; description: string | null; kind: string; character_id: string | null; reveal_book_id: string | null; reveal_chapter: number | null };
export function PinEditor({ mapId, image, pins, people, books }: { mapId: string; image: string; pins: Pin[]; people: [string, string][]; books: [string, string][] }) {
  const [sel, setSel] = useState<string>('new');
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [state, action, pending] = useActionState(savePin, null);
  const [, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const cur = pins.find((p) => p.id === sel);
  const at = cur && !pos ? { x: cur.x, y: cur.y } : pos;
  function tap(e: React.MouseEvent) {
    const r = box.current!.getBoundingClientRect();
    setPos({ x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10 });
  }
  if (!image) return <p className="muted">Upload the map picture above and save, then come back to place pins.</p>;
  return (
    <div className="d-pins">
      <div ref={box} className="d-map" onClick={tap} role="application" aria-label="Map. Tap to place the pin.">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" draggable={false} />
        {pins.map((p) => <button key={p.id} type="button" className={`d-pin${p.id === sel ? ' on' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={p.label} onClick={(e) => { e.stopPropagation(); setSel(p.id); setPos(null); }} />)}
        {at && sel === 'new' && <span className="d-pin ghost" style={{ left: `${at.x}%`, top: `${at.y}%` }} />}
        {at && sel !== 'new' && pos && <span className="d-pin ghost" style={{ left: `${pos.x}%`, top: `${pos.y}%` }} />}
      </div>
      <form action={action} className="dform" key={sel}>
        <input type="hidden" name="map_id" value={mapId} /><input type="hidden" name="_id" value={cur?.id ?? ''} />
        <input type="hidden" name="x" value={at?.x ?? ''} /><input type="hidden" name="y" value={at?.y ?? ''} />
        <p className="hint">{cur ? `Editing “${cur.label}”. Tap the map to move it.` : at ? 'Spot chosen. Name it below.' : 'Tap the map where the pin should go.'}</p>
        <div className="dgrid">
          <div className="field half"><label htmlFor="pin-label">Name</label><input id="pin-label" name="label" defaultValue={cur?.label ?? ''} required /></div>
          <div className="field half"><label htmlFor="pin-kind">Kind</label><select id="pin-kind" name="kind" defaultValue={cur?.kind ?? 'place'}>{Object.entries(PIN_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="field"><label htmlFor="pin-desc">Its story</label><textarea id="pin-desc" name="description" rows={3} defaultValue={cur?.description ?? ''} /></div>
          <div className="field half"><label htmlFor="pin-char">Linked character</label><select id="pin-char" name="character_id" defaultValue={cur?.character_id ?? ''}><option value="">None</option>{people.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></div>
          <div className="field half"><label htmlFor="pin-book">Hidden until book…</label><select id="pin-book" name="reveal_book_id" defaultValue={cur?.reveal_book_id ?? ''}><option value="">Show to everyone</option>{books.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></div>
          <div className="field half"><label htmlFor="pin-ch">…chapter</label><input id="pin-ch" name="reveal_chapter" type="number" min={1} defaultValue={cur?.reveal_chapter ?? ''} /></div>
        </div>
        <div className="dbar">
          <button className="btn small" disabled={pending || !at}>{pending ? 'Saving…' : cur ? 'Save pin' : 'Add pin'}</button>
          {cur && <button type="button" className="btn small ghost" onClick={() => { setSel('new'); setPos(null); }}>New pin instead</button>}
          {state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}
        </div>
        {cur && <div className="d-danger"><span /><button type="button" className="btn small danger" onClick={() => { if (confirm('Delete this pin?')) { const fd = new FormData(); fd.set('_id', cur.id); fd.set('map_id', mapId); start(() => deletePin(fd)); setSel('new'); } }}>Delete pin</button></div>}
      </form>
    </div>
  );
}

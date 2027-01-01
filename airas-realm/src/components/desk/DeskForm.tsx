'use client';
import { useActionState } from 'react';
import { saveRecord, saveSettings } from '@/app/actions/desk';
import type { FormState } from '@/app/actions/public';
import type { Field } from '@/lib/desk-config';
import { fromMinor } from '@/lib/format';
import { DateTimeField, GalleryField, ImageField } from './ImageField';

export type Refs = Record<'books' | 'series' | 'characters', [string, string][]>;
type Row = Record<string, unknown>;

function str(v: unknown) { return v == null ? '' : String(v); }

function Control({ f, row, refs, multi }: { f: Field; row: Row; refs: Refs; multi: Record<string, string[]> }) {
  const v = row[f.name], id = `f-${f.name}`;
  switch (f.type) {
    case 'text': case 'email': return <input id={id} name={f.name} type={f.type === 'email' ? 'email' : 'text'} defaultValue={str(v)} required={f.required} />;
    case 'textarea': return <textarea id={id} name={f.name} defaultValue={str(v)} rows={3} />;
    case 'md': return <textarea id={id} name={f.name} defaultValue={str(v)} rows={9} />;
    case 'int': case 'num': return <input id={id} name={f.name} type="number" step={f.type === 'num' ? 'any' : 1} inputMode="decimal" defaultValue={str(v)} />;
    case 'money': return <div className="money"><span>{f.cur === 'USD' ? '$' : '₦'}</span><input id={id} name={f.name} inputMode="decimal" defaultValue={fromMinor(v as number | null)} placeholder="0" /></div>;
    case 'bool': return <label className="check"><input id={id} type="checkbox" name={f.name} defaultChecked={!!v} /> Yes</label>;
    case 'tags': return <input id={id} name={f.name} defaultValue={Array.isArray(v) ? v.join(', ') : ''} />;
    case 'lines': return <textarea id={id} name={f.name} rows={5} defaultValue={Array.isArray(v) ? v.join('\n') : ''} />;
    case 'links': return <textarea id={id} name={f.name} rows={3} defaultValue={Array.isArray(v) ? (v as { label: string; url: string }[]).map((l) => `${l.label} | ${l.url}`).join('\n') : ''} placeholder="Webnovel | https://…" />;
    case 'socials': return <textarea id={id} name={f.name} rows={4} defaultValue={v && typeof v === 'object' ? Object.entries(v as Record<string, string>).map(([k, u]) => `${k} | ${u}`).join('\n') : ''} placeholder="instagram | https://instagram.com/…" />;
    case 'image': return <ImageField name={f.name} value={str(v)} bucket={f.bucket ?? 'art'} label={f.label} />;
    case 'gallery': return <GalleryField name={f.name} value={Array.isArray(v) ? (v as string[]) : []} bucket={f.bucket ?? 'art'} />;
    case 'select': return <select id={id} name={f.name} defaultValue={str(v) || f.options?.[0]?.[0]}>{f.options?.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>;
    case 'ref': return <select id={id} name={f.name} defaultValue={str(v)}><option value="">None</option>{(refs[f.ref!] ?? []).map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>;
    case 'datetime': return <DateTimeField name={f.name} value={str(v)} label={f.label} />;
    case 'color': return <input id={id} name={f.name} type="color" defaultValue={str(v) || '#5a17ff'} className="color" />;
    case 'multi': return <div className="multi">{(refs[f.ref!] ?? []).map(([o, l]) => <label key={o} className="check"><input type="checkbox" name={f.name} value={o} defaultChecked={(multi[f.name] ?? []).includes(o)} /> {l}</label>)}{!(refs[f.ref!] ?? []).length && <span className="muted">Nothing to pick yet.</span>}</div>;
  }
}

/** One form for every kind of record. What it shows comes from lib/desk-config.ts. */
export default function DeskForm({ resource, fields, row, refs, multi = {}, id, body, bodyLabel, settings }: { resource: string; fields: Field[]; row: Row; refs: Refs; multi?: Record<string, string[]>; id?: string; body?: string; bodyLabel?: string; settings?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(settings ? saveSettings : saveRecord, null);
  return (
    <form action={action} className="dform">
      <input type="hidden" name="_resource" value={resource} /><input type="hidden" name="_id" value={id ?? ''} />
      <div className="dgrid">
        {fields.map((f) => (
          <div key={f.name} className={`field${f.half ? ' half' : ''}${f.type === 'bool' ? ' isbool' : ''}`}>
            <label htmlFor={`f-${f.name}`}>{f.label}{f.required && ' *'}</label>
            <Control f={f} row={row} refs={refs} multi={multi} />
            {f.hint && <span className="hint">{f.hint}</span>}
          </div>
        ))}
        {bodyLabel !== undefined && <div className="field"><label htmlFor="f-body">{bodyLabel}</label><textarea id="f-body" name="_body" rows={18} defaultValue={body ?? ''} className="manuscript" /><span className="hint">Write it here or paste it in. Blank lines start a new paragraph. Use *** on its own line for a scene break.</span></div>}
      </div>
      <div className="dbar">
        <button className="btn" disabled={pending}>{pending ? 'Saving…' : id || settings ? 'Save changes' : 'Create'}</button>
        {state && <span className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</span>}
      </div>
    </form>
  );
}

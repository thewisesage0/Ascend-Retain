'use client';
import { useState } from 'react';
import { uploadImage } from '@/lib/upload';

/** Pick a picture; it uploads at once and the address is saved with the form. */
export function ImageField({ name, value, bucket, label }: { name: string; value: string; bucket: 'covers' | 'art'; label: string }) {
  const [url, setUrl] = useState(value);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function pick(f?: File) {
    if (!f) return; setBusy(true); setErr('');
    try { setUrl(await uploadImage(f, bucket)); } catch (e) { setErr(e instanceof Error ? e.message : 'Upload failed.'); }
    setBusy(false);
  }
  return (
    <div className="img-field">
      <input type="hidden" name={name} value={url} />
      <div className="img-prev">{url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="" /> : <span>No picture</span>}</div>
      <div className="stack" style={{ ['--gap' as string]: '8px' }}>
        <label className="btn small ghost" style={{ cursor: 'pointer' }}>{busy ? 'Uploading…' : url ? 'Change picture' : 'Choose picture'}
          <input type="file" accept="image/*" hidden disabled={busy} aria-label={label} onChange={(e) => pick(e.target.files?.[0])} /></label>
        {url && <button type="button" className="linkish small" onClick={() => setUrl('')}>Remove</button>}
        {err && <span className="form-msg err" role="alert">{err}</span>}
      </div>
    </div>
  );
}

export function GalleryField({ name, value, bucket }: { name: string; value: string[]; bucket: 'covers' | 'art' }) {
  const [urls, setUrls] = useState(value);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function add(files: FileList | null) {
    if (!files?.length) return; setBusy(true); setErr('');
    try { const got: string[] = []; for (const f of Array.from(files).slice(0, 12)) got.push(await uploadImage(f, bucket)); setUrls((u) => [...u, ...got]); } catch (e) { setErr(e instanceof Error ? e.message : 'Upload failed.'); }
    setBusy(false);
  }
  return (
    <div className="stack" style={{ ['--gap' as string]: '10px' }}>
      <textarea name={name} value={urls.join('\n')} readOnly hidden />
      <div className="gal-prev">{urls.map((u) => <div key={u}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" /><button type="button" aria-label="Remove picture" onClick={() => setUrls(urls.filter((x) => x !== u))}>×</button></div>)}</div>
      <label className="btn small ghost" style={{ cursor: 'pointer', justifySelf: 'start' }}>{busy ? 'Uploading…' : 'Add pictures'}<input type="file" accept="image/*" multiple hidden disabled={busy} onChange={(e) => add(e.target.files)} /></label>
      {err && <span className="form-msg err" role="alert">{err}</span>}
    </div>
  );
}

/** A date and time in the author's own clock, saved as one exact moment. */
export function DateTimeField({ name, value, label }: { name: string; value: string; label: string }) {
  const local = (iso: string) => { if (!iso) return ''; const d = new Date(iso); if (Number.isNaN(+d)) return ''; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  const [v, setV] = useState(local(value));
  return (<><input type="datetime-local" value={v} onChange={(e) => setV(e.target.value)} aria-label={label} /><input type="hidden" name={name} value={v ? new Date(v).toISOString() : ''} /></>);
}

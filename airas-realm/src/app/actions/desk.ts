'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { getSettings, getViewer } from '@/lib/data';
import { hasSupabase, serverFlags } from '@/lib/env';
import { RESOURCES, SETTINGS_FIELDS, type Field } from '@/lib/desk-config';
import { slugify, toMinor, wordCount } from '@/lib/format';
import { splitManuscript, tidy } from '@/lib/manuscript';
import { absolute, emailHtml, escapeHtml, miniMarkdown, sendEmail, sendMany } from '@/lib/mail';
import { supabaseAdmin } from '@/lib/supabase/server';
import type { FormState } from './public';

const NOT_NULL_INTS = new Set(['free_chapters', 'sort', 'download_limit_per_day']);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Every Desk action starts here. Only the author's own sign-in gets through, and the database checks it again. */
type Author = { ok: false; error: string } | { ok: true; sb: NonNullable<Awaited<ReturnType<typeof supabaseServer>>>; id: string; email: string };
async function author(): Promise<Author> {
  if (!hasSupabase) return { ok: false, error: 'Connect the database first. Nothing can be saved in preview mode.' };
  const v = await getViewer();
  if (!v.user) redirect('/login?next=/desk');
  if (!v.isAuthor) return { ok: false, error: 'Only the author can do this.' };
  return { ok: true, sb: (await supabaseServer())!, id: v.user.id, email: v.user.email };
}
const fail = (m: string): FormState => ({ ok: false, message: m });
const done = () => { revalidatePath('/', 'layout'); };

function niceError(e: { code?: string; message?: string }): string {
  const m = e.message ?? '';
  if (e.code === '23505') return 'That web address is already used. Please choose another.';
  if (/paid_books_have_a_price/.test(m)) return 'A paid, visible book needs a price. Add one, or make it a draft.';
  if (e.code === '23514') return 'One of the values is not allowed. Please check the web address and numbers.';
  if (e.code === '42501') return 'Your account is not allowed to do this. Sign in as the author.';
  if (e.code === '23503') return 'That is still in use somewhere. Remove it from there first.';
  return 'It could not be saved. Please check the form and try again.';
}

function readField(f: Field, fd: FormData): { skip?: boolean; value?: unknown } {
  const raw = fd.get(f.name);
  const s = typeof raw === 'string' ? raw.trim() : '';
  switch (f.type) {
    case 'bool': return { value: fd.get(f.name) === 'on' };
    case 'int': { if (!s) return NOT_NULL_INTS.has(f.name) ? { skip: true } : { value: null }; const n = Math.round(Number(s)); return Number.isFinite(n) ? { value: n } : { skip: true }; }
    case 'num': { if (!s) return { value: null }; const n = Number(s); return Number.isFinite(n) ? { value: n } : { value: null }; }
    case 'money': return { value: s ? toMinor(s) : null };
    case 'tags': return { value: s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 30) };
    case 'lines': case 'gallery': return { value: (typeof raw === 'string' ? raw : '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 60) };
    case 'links': return { value: (typeof raw === 'string' ? raw : '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter(([a, b]) => a && b && /^https?:\/\//i.test(b)).map(([label, url]) => ({ label, url })) };
    case 'socials': return { value: Object.fromEntries((typeof raw === 'string' ? raw : '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter(([a, b]) => a && b && /^https?:\/\//i.test(b)).map(([k, u]) => [k.toLowerCase(), u])) };
    case 'datetime': { if (!s) return { value: null }; const d = new Date(s); return Number.isNaN(+d) ? { value: null } : { value: d.toISOString() }; }
    case 'multi': return { skip: true };
    case 'ref': case 'select': return { value: s || null };
    default: return { value: s || null };
  }
}

export async function saveRecord(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const key = String(fd.get('_resource') ?? ''), id = String(fd.get('_id') ?? '');
  const r = RESOURCES[key]; if (!r) return fail('Unknown page.');
  const row: Record<string, unknown> = {};
  for (const f of r.fields) { const x = readField(f, fd); if (!x.skip) row[f.name] = x.value; }

  const title = String(row[r.titleField] ?? '').trim();
  if (!title) return fail('Please fill in the title.');
  for (const f of r.fields) if (f.required && (row[f.name] === null || row[f.name] === '')) return fail(`Please fill in “${f.label}”.`);
  if ('slug' in row || r.fields.some((f) => f.name === 'slug')) {
    const slug = String(row.slug ?? '').trim() || slugify(title);
    if (!SLUG.test(slug)) return fail('The web address may only have lowercase letters, numbers and single dashes.');
    row.slug = slug;
  }
  for (const f of r.fields) if ((f.name === 'title' || f.name === 'name') && row[f.name] == null) row[f.name] = title;
  if (key === 'books') {
    if (row.status === 'published') { const { data } = id ? await a.sb.from('books').select('published_at').eq('id', id).maybeSingle() : { data: null }; if (!data?.published_at) row.published_at = new Date().toISOString(); }
    if (row.status === 'preorder' && !row.release_at) return fail('A pre-order needs a release date.');
  }
  if (key === 'vault' && row.release_at == null) row.release_at = new Date().toISOString();
  const bodyText = r.body ? String(fd.get('_body') ?? '') : '';
  if (r.body?.count) row[r.body.count] = wordCount(bodyText);

  const q = id ? a.sb.from(r.table).update(row).eq('id', id).select('id').single() : a.sb.from(r.table).insert(row).select('id').single();
  const { data, error } = await q;
  if (error || !data) return fail(niceError(error ?? {}));
  const rid = data.id as string;

  if (r.body) { const e = await a.sb.from(r.body.table).upsert({ [r.body.fk]: rid, body: bodyText, updated_at: new Date().toISOString() }); if (e.error) return fail(niceError(e.error)); }
  for (const f of r.fields) if (f.type === 'multi' && f.link) {
    const picked = [...new Set(fd.getAll(f.name).map(String).filter(Boolean))];
    await a.sb.from(f.link.table).delete().eq(f.link.fk, rid);
    if (picked.length) { const e = await a.sb.from(f.link.table).insert(picked.map((p, i) => ({ [f.link!.fk]: rid, [f.link!.other]: p, ...(f.link!.table === 'bundle_books' ? { sort: i } : {}) }))); if (e.error) return fail(niceError(e.error)); }
  }
  done();
  redirect(`/desk/${key}/${rid}?saved=1`);
}

export async function deleteRecord(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  const r = RESOURCES[String(fd.get('_resource') ?? '')], id = String(fd.get('_id') ?? '');
  if (!r || !id) return;
  await a.sb.from(r.table).delete().eq('id', id);
  done(); redirect(`/desk/${r.key}?deleted=1`);
}

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const row: Record<string, unknown> = {};
  for (const f of SETTINGS_FIELDS) { const x = readField(f, fd); if (!x.skip) row[f.name] = x.value; }
  if (!String(row.site_title ?? '').trim() || !String(row.pen_name ?? '').trim()) return fail('The site name and pen name cannot be empty.');
  row.updated_at = new Date().toISOString();
  const { error } = await a.sb.from('site_settings').update(row).eq('id', 1);
  if (error) return fail(niceError(error));
  done(); return { ok: true, message: 'Saved. The site is updated.' };
}

/* ---------- Chapters ---------- */
export async function saveChapter(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const book = String(fd.get('book_id') ?? ''), id = String(fd.get('_id') ?? '');
  const number = Math.round(Number(fd.get('number'))), title = String(fd.get('title') ?? '').trim(), body = tidy(String(fd.get('body') ?? ''));
  if (!book || !Number.isFinite(number) || number < 1) return fail('Please give the chapter a number (1 or more).');
  if (!title) return fail('Please give the chapter a title.');
  const published = fd.get('published') === 'on';
  const early = String(fd.get('early_access_until') ?? '').trim();
  const row = { book_id: book, number, title, published, word_count: wordCount(body), early_access_until: early && !Number.isNaN(+new Date(early)) ? new Date(early).toISOString() : null, ...(published ? { published_at: new Date().toISOString() } : {}), updated_at: new Date().toISOString() };
  const { data, error } = id ? await a.sb.from('chapters').update(row).eq('id', id).select('id').single() : await a.sb.from('chapters').insert(row).select('id').single();
  if (error || !data) return fail(error?.code === '23505' ? `Chapter ${number} already exists in this book. Pick another number.` : niceError(error ?? {}));
  const e2 = await a.sb.from('chapter_bodies').upsert({ chapter_id: data.id, body, updated_at: new Date().toISOString() });
  if (e2.error) return fail(niceError(e2.error));
  done(); redirect(`/desk/books/${book}/chapters/${data.id}?saved=1`);
}

export async function deleteChapter(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  const book = String(fd.get('book_id') ?? '');
  await a.sb.from('chapters').delete().eq('id', String(fd.get('_id') ?? ''));
  done(); redirect(`/desk/books/${book}/chapters`);
}

export async function publishAllChapters(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  const book = String(fd.get('book_id') ?? '');
  await a.sb.from('chapters').update({ published: true, published_at: new Date().toISOString() }).eq('book_id', book).eq('published', false);
  done(); redirect(`/desk/books/${book}/chapters?saved=1`);
}

/** Turns one long file into chapters. Everything arrives as a draft so nothing goes live by accident. */
export async function importManuscript(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const book = String(fd.get('book_id') ?? ''), file = fd.get('file'), pasted = String(fd.get('text') ?? '');
  let text = pasted;
  if (file instanceof File && file.size > 0) {
    if (file.size > 8 * 1024 * 1024) return fail('That file is over 8 MB. Please split it, or paste the text instead.');
    const name = file.name.toLowerCase();
    if (name.endsWith('.docx')) {
      const mammoth = await import('mammoth');
      text = (await mammoth.extractRawText({ buffer: Buffer.from(await file.arrayBuffer()) })).value;
    } else if (/\.(txt|md|markdown)$/.test(name)) text = await file.text();
    else return fail('Please upload a .docx, .txt or .md file. For a PDF, copy the text and paste it.');
  }
  if (text.trim().length < 20) return fail('There is no text to import.');
  const replace = fd.get('replace') === 'on';
  const { data: last } = await a.sb.from('chapters').select('number').eq('book_id', book).order('number', { ascending: false }).limit(1);
  const start = replace ? 1 : ((last?.[0]?.number as number | undefined) ?? 0) + 1;
  const parts = splitManuscript(text, start);
  if (!parts.length) return fail('We could not find any chapters in that text.');
  if (replace) await a.sb.from('chapters').delete().eq('book_id', book);
  let n = 0;
  for (const p of parts) {
    const { data, error } = await a.sb.from('chapters').insert({ book_id: book, number: p.number, title: p.title, word_count: p.words, published: false }).select('id').single();
    if (error || !data) return fail(`Stopped at chapter ${p.number}: ${niceError(error ?? {})} ${n} chapter(s) were added.`);
    await a.sb.from('chapter_bodies').insert({ chapter_id: data.id, body: p.body }); n++;
  }
  done(); return { ok: true, message: `Added ${n} chapter${n > 1 ? 's' : ''} as drafts. Read them over, then publish.` };
}

/* ---------- Ebook files (the upload itself goes straight from the browser to private storage) ---------- */
export async function registerFile(fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const book = String(fd.get('book_id') ?? ''), path = String(fd.get('path') ?? ''), format = String(fd.get('format') ?? '');
  if (!['pdf', 'epub'].includes(format) || !path.startsWith(`${book}/`)) return fail('That file was not accepted.');
  const { data: old } = await a.sb.from('book_files').select('storage_path').eq('book_id', book).eq('format', format).maybeSingle();
  const { error } = await a.sb.from('book_files').upsert({ book_id: book, format, storage_path: path, original_name: String(fd.get('name') ?? '').slice(0, 200), size_bytes: Number(fd.get('size')) || null }, { onConflict: 'book_id,format' });
  if (error) return fail(niceError(error));
  if (old?.storage_path && old.storage_path !== path) await a.sb.storage.from('ebooks').remove([old.storage_path]);
  done(); revalidatePath(`/desk/books/${book}`); return { ok: true, message: 'File saved.' };
}
export async function deleteFile(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  const { data } = await a.sb.from('book_files').select('storage_path, book_id').eq('id', String(fd.get('_id'))).maybeSingle();
  if (!data) return;
  await a.sb.from('book_files').delete().eq('id', String(fd.get('_id')));
  await a.sb.storage.from('ebooks').remove([data.storage_path]);
  revalidatePath(`/desk/books/${data.book_id}`);
}

/* ---------- Relationships & map pins ---------- */
export async function addRelation(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const me = String(fd.get('me') ?? ''), other = String(fd.get('other') ?? ''), kind = String(fd.get('kind') ?? ''), dir = String(fd.get('dir') ?? 'from');
  if (!other || other === me) return fail('Pick another character.');
  const row = { from_id: dir === 'to' ? other : me, to_id: dir === 'to' ? me : other, kind, label: String(fd.get('label') ?? '').trim() || null, note: String(fd.get('note') ?? '').trim() || null };
  const { error } = await a.sb.from('character_relations').insert(row);
  if (error) return fail(error.code === '23505' ? 'That tie already exists.' : niceError(error));
  done(); revalidatePath(`/desk/characters/${me}`); return { ok: true, message: 'Added.' };
}
export async function removeRelation(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  await a.sb.from('character_relations').delete().eq('id', String(fd.get('_id'))); done(); revalidatePath(`/desk/characters/${String(fd.get('me'))}`);
}
export async function savePin(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const map = String(fd.get('map_id') ?? ''), id = String(fd.get('_id') ?? ''), label = String(fd.get('label') ?? '').trim();
  const x = Number(fd.get('x')), y = Number(fd.get('y'));
  if (!label) return fail('Give the pin a name.');
  if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) return fail('Tap the map to place the pin.');
  const ch = Math.round(Number(fd.get('reveal_chapter')));
  const row = { map_id: map, x, y, label, description: String(fd.get('description') ?? '').trim() || null, kind: String(fd.get('kind') ?? 'place'), character_id: String(fd.get('character_id') ?? '') || null, reveal_book_id: String(fd.get('reveal_book_id') ?? '') || null, reveal_chapter: ch > 0 ? ch : null };
  const { error } = id ? await a.sb.from('map_pins').update(row).eq('id', id) : await a.sb.from('map_pins').insert(row);
  if (error) return fail(niceError(error));
  done(); revalidatePath(`/desk/maps/${map}`); return { ok: true, message: 'Pin saved.' };
}
export async function deletePin(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  await a.sb.from('map_pins').delete().eq('id', String(fd.get('_id'))); done(); revalidatePath(`/desk/maps/${String(fd.get('map_id'))}`);
}

/* ---------- Readers, reviews, letters, salon ---------- */
export async function grantBook(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const { data, error } = await a.sb.rpc('author_grant_book', { p_email: String(fd.get('email') ?? ''), p_book: String(fd.get('book') ?? '') });
  if (error) return fail(niceError(error));
  if (data === 'no_account') return fail('There is no account with that email yet. They need to sign up first.');
  revalidatePath('/desk/readers'); return { ok: true, message: 'Gift added to their shelf.' };
}
export async function setReviewStatus(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  const id = String(fd.get('_id')), status = String(fd.get('status'));
  if (status === 'delete') await a.sb.from('reviews').delete().eq('id', id);
  else if (['approved', 'pending', 'hidden'].includes(status)) await a.sb.from('reviews').update({ status }).eq('id', id);
  done(); revalidatePath('/desk/reviews');
}
export async function sendBroadcast(_: FormState, fd: FormData): Promise<FormState> {
  const a = await author(); if (!a.ok) return fail(a.error);
  const subject = String(fd.get('subject') ?? '').trim(), body = String(fd.get('body') ?? '').trim(), test = fd.get('mode') === 'test';
  if (!subject || !body) return fail('Please write a subject and a message.');
  if (!serverFlags().email || !serverFlags().admin) return fail('Email is not connected yet. Add the Resend key first.');
  const s = await getSettings();
  const html = (token: string) => emailHtml({ title: subject, bodyHtml: miniMarkdown(body), site: s.site_title, footer: `You are receiving this because you joined the letters of ${escapeHtml(s.pen_name)}. <a href="${absolute(`/unsubscribe?t=${token}`)}">Unsubscribe</a>.` });
  if (test) {
    const ok = await sendEmail({ to: a.email, subject: `[Test] ${subject}`, html: html('00000000-0000-0000-0000-000000000000'), text: body });
    return ok ? { ok: true, message: `A test was sent to ${a.email}.` } : fail('The test email could not be sent. Check the Resend key and sender address.');
  }
  const { data: subs } = await supabaseAdmin().from('subscribers').select('email, token').eq('status', 'confirmed');
  if (!subs?.length) return fail('There is nobody on the list yet.');
  const sent = await sendMany(subs.map((x) => ({ to: x.email as string, subject, html: html(x.token as string), text: `${body}\n\nUnsubscribe: ${absolute(`/unsubscribe?t=${x.token}`)}` })));
  await a.sb.from('broadcasts').insert({ subject, body, recipients: sent });
  revalidatePath('/desk/letters');
  return sent ? { ok: true, message: `Sent to ${sent} reader${sent > 1 ? 's' : ''}.` } : fail('Nothing was sent. Check the Resend key and sender address.');
}
export async function moderate(fd: FormData) {
  const a = await author(); if (!a.ok) return;
  const act = String(fd.get('act')), msg = String(fd.get('message_id') ?? ''), user = String(fd.get('user_id') ?? ''), report = String(fd.get('report_id') ?? '');
  if (act === 'hide' && msg) await a.sb.from('chat_messages').update({ deleted: true }).eq('id', msg);
  if (act === 'ban' && user) { await a.sb.from('chat_bans').upsert({ user_id: user, reason: 'Muted by the author' }); if (msg) await a.sb.from('chat_messages').update({ deleted: true }).eq('id', msg); }
  if (act === 'unban' && user) await a.sb.from('chat_bans').delete().eq('user_id', user);
  if (report && act !== 'unban') await a.sb.from('chat_reports').delete().eq('id', report);
  revalidatePath('/desk/salon');
}

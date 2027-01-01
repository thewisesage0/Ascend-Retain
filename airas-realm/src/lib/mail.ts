import 'server-only';
import { siteUrl } from './env';

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** A small, safe Markdown: paragraphs, **bold**, *italic*, [links](https://…) and line breaks. Everything else is plain text. */
export function miniMarkdown(md: string): string {
  const inline = (t: string) => escapeHtml(t)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" style="color:#5a17ff">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return md.replace(/\r\n?/g, '\n').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p style="margin:0 0 18px">${inline(p).replace(/\n/g, '<br>')}</p>`).join('');
}

export function emailHtml(o: { title: string; bodyHtml: string; cta?: { label: string; url: string }; footer?: string; site?: string }): string {
  const site = o.site || "Aira's Realm";
  return `<!doctype html><html><body style="margin:0;background:#f6f3ff;padding:28px 12px;font-family:Georgia,'Times New Roman',serif;color:#12052e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border-radius:18px;padding:36px 32px" cellpadding="0" cellspacing="0"><tr><td>
<div style="font:400 12px/1 'Courier New',monospace;letter-spacing:.18em;text-transform:uppercase;color:#5a17ff;margin-bottom:22px">${escapeHtml(site)}</div>
<h1 style="font:400 26px/1.2 Georgia,serif;margin:0 0 22px">${escapeHtml(o.title)}</h1>
<div style="font-size:17px;line-height:1.65">${o.bodyHtml}</div>
${o.cta ? `<p style="margin:26px 0 6px"><a href="${escapeHtml(o.cta.url)}" style="display:inline-block;background:#12052e;color:#fff;text-decoration:none;padding:14px 26px;border-radius:99px;font:600 15px Arial,sans-serif">${escapeHtml(o.cta.label)}</a></p>` : ''}
</td></tr></table>
<p style="max-width:520px;font:400 12.5px/1.6 Arial,sans-serif;color:#655a7d;margin:18px 0 0">${o.footer ?? ''}</p>
</td></tr></table></body></html>`;
}

type Mail = { to: string; subject: string; html: string; text?: string; replyTo?: string; unsubscribeUrl?: string };

const payload = (m: Mail) => ({
  from: process.env.EMAIL_FROM || "Aira's Realm <onboarding@resend.dev>", to: [m.to], subject: m.subject, html: m.html, text: m.text, reply_to: m.replyTo,
  headers: m.unsubscribeUrl ? { 'List-Unsubscribe': `<${m.unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined,
});

/** Sends one email through Resend. Returns false (and does not throw) when email is not set up or fails. */
export async function sendEmail(m: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload(m)) });
    if (!r.ok) console.error('[mail]', r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) { console.error('[mail]', e); return false; }
}

/** Sends many emails, 100 per request. Returns how many went out. */
export async function sendMany(list: Mail[]): Promise<number> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return 0;
  let sent = 0;
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    try {
      const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(chunk.map(payload)) });
      if (r.ok) sent += chunk.length; else console.error('[mail batch]', r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.error('[mail batch]', e); }
  }
  return sent;
}

export const absolute = (path: string) => siteUrl() + path;

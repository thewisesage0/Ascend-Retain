'use server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { hasSupabase, serverFlags } from '@/lib/env';
import { absolute, emailHtml, escapeHtml, sendEmail } from '@/lib/mail';
import { getSettings } from '@/lib/data';

export type FormState = { ok: boolean; message: string } | null;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Join the newsletter. With email set up the reader confirms by link; without it they are added straight away. */
export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('website')) return { ok: true, message: 'Thank you!' }; // a hidden field only robots fill in
  const email = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  if (!EMAIL.test(email)) return { ok: false, message: 'That email does not look right. Please check it.' };
  if (!hasSupabase || !serverFlags().admin) return { ok: true, message: 'Thank you! (The newsletter switches on once the site is connected.)' };

  const sb = supabaseAdmin();
  const s = await getSettings();
  const mailOn = serverFlags().email;
  const { data: found } = await sb.from('subscribers').select('id, status, token').ilike('email', email).maybeSingle();
  if (found?.status === 'confirmed') return { ok: true, message: 'You are already on the list. Thank you!' };

  let token = found?.token as string | undefined;
  if (!found) {
    const { data, error } = await sb.from('subscribers').insert({ email, source: String(fd.get('source') ?? 'site').slice(0, 30), status: mailOn ? 'pending' : 'confirmed', confirmed_at: mailOn ? null : new Date().toISOString() }).select('token').single();
    if (error) return { ok: false, message: 'Something went wrong. Please try again.' };
    token = data.token;
  } else if (!mailOn) {
    await sb.from('subscribers').update({ status: 'confirmed', confirmed_at: new Date().toISOString() }).eq('id', found.id);
  }
  if (!mailOn) return { ok: true, message: 'You are on the list. Thank you!' };

  const sent = await sendEmail({
    to: email, subject: `Confirm your place in ${s.site_title}`,
    html: emailHtml({ title: 'One tap to join', bodyHtml: `<p style="margin:0 0 12px">Please confirm your email so ${escapeHtml(s.pen_name)} can send you news of new books and chapters.</p>`, cta: { label: 'Yes, add me', url: absolute(`/letters/confirm?t=${token}`) }, footer: 'If this was not you, ignore this email and nothing happens.', site: s.site_title }),
    text: `Confirm your email: ${absolute(`/letters/confirm?t=${token}`)}`,
  });
  return sent ? { ok: true, message: 'Almost there! Check your email and tap the link to confirm.' } : { ok: false, message: 'We could not send the confirmation email. Please try again later.' };
}

/** A message from the contact page goes to the author's inbox. */
export async function contact(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('website')) return { ok: true, message: 'Thank you!' };
  const name = String(fd.get('name') ?? '').trim().slice(0, 80), email = String(fd.get('email') ?? '').trim().slice(0, 200), msg = String(fd.get('message') ?? '').trim().slice(0, 4000);
  if (!name || !EMAIL.test(email) || msg.length < 5) return { ok: false, message: 'Please fill in your name, a valid email and a message.' };
  const s = await getSettings();
  if (!s.contact_email || !serverFlags().email) return { ok: false, message: 'Messages are not switched on yet. Please try again soon.' };
  const ok = await sendEmail({ to: s.contact_email, replyTo: email, subject: `Message from ${name}`, html: emailHtml({ title: `Message from ${name}`, bodyHtml: `<p style="margin:0 0 12px">${escapeHtml(email)}</p><p style="white-space:pre-wrap">${escapeHtml(msg)}</p>`, site: s.site_title }), text: `${name} <${email}>\n\n${msg}` });
  return ok ? { ok: true, message: 'Sent! She will get back to you.' } : { ok: false, message: 'We could not send that. Please try again later.' };
}

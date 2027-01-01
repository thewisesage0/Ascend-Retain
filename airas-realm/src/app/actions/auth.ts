'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/env';
import { safeNext } from '@/lib/format';
import type { FormState } from './public';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const origin = async () => siteUrl() !== 'http://localhost:3000' ? siteUrl() : (await headers()).get('origin') || siteUrl();

const nice = (m: string) =>
  /invalid login/i.test(m) ? 'That email and password do not match.' : /not confirmed/i.test(m) ? 'Please confirm your email first. We sent you a link.' :
  /already registered/i.test(m) ? 'There is already an account with that email. Try signing in.' : /password/i.test(m) ? 'Please choose a longer password (at least 8 characters).' :
  /rate|too many|seconds/i.test(m) ? 'Too many tries. Please wait a minute and try again.' : 'Something went wrong. Please try again.';

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await supabaseServer();
  if (!sb) return { ok: false, message: 'Sign-in switches on once the site is connected to its database.' };
  const { error } = await sb.auth.signInWithPassword({ email: String(fd.get('email') ?? '').trim(), password: String(fd.get('password') ?? '') });
  if (error) return { ok: false, message: nice(error.message) };
  revalidatePath('/', 'layout');
  redirect(safeNext(fd.get('next')));
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await supabaseServer();
  if (!sb) return { ok: false, message: 'Sign-up switches on once the site is connected to its database.' };
  const email = String(fd.get('email') ?? '').trim(), password = String(fd.get('password') ?? ''), name = String(fd.get('name') ?? '').trim().slice(0, 40);
  if (!EMAIL.test(email)) return { ok: false, message: 'Please enter a valid email.' };
  if (password.length < 8) return { ok: false, message: 'Please choose a password of at least 8 characters.' };
  if (!name) return { ok: false, message: 'Please tell us what to call you.' };
  const next = safeNext(fd.get('next'));
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` } });
  if (error) return { ok: false, message: nice(error.message) };
  if (data.session) { revalidatePath('/', 'layout'); redirect(next); }
  return { ok: true, message: 'Almost there! We sent a link to your email. Tap it to finish.' };
}

export async function forgot(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await supabaseServer();
  if (!sb) return { ok: false, message: 'Not available until the site is connected.' };
  const email = String(fd.get('email') ?? '').trim();
  if (!EMAIL.test(email)) return { ok: false, message: 'Please enter a valid email.' };
  await sb.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/account/password` });
  return { ok: true, message: 'If there is an account for that email, a reset link is on its way.' };
}

export async function setPassword(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await supabaseServer();
  const p = String(fd.get('password') ?? '');
  if (!sb) return { ok: false, message: 'Not available until the site is connected.' };
  if (p.length < 8) return { ok: false, message: 'Please choose at least 8 characters.' };
  const { error } = await sb.auth.updateUser({ password: p });
  return error ? { ok: false, message: nice(error.message) } : { ok: true, message: 'Your password is changed.' };
}

export async function signOut() {
  const sb = await supabaseServer();
  await sb?.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

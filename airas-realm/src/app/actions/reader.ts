'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import { getSettings, getViewer } from '@/lib/data';
import { chooseCurrency, preferredCurrency, priceIn, type Currency } from '@/lib/format';
import * as paystack from '@/lib/paystack';
import { serverFlags, siteUrl } from '@/lib/env';
import type { FormState } from './public';

const signIn = (next: string) => redirect(`/login?next=${encodeURIComponent(next)}`);

/* ------------------------------------------------------------------ buying */

/** Starts a Paystack payment for a book, a bundle or a membership. The price is read from the database here, never from the browser. */
export async function startCheckout(_: FormState, fd: FormData): Promise<FormState> {
  const kind = String(fd.get('kind')), id = String(fd.get('id')), back = String(fd.get('back') || '/');
  if (!['book', 'bundle', 'membership'].includes(kind)) return { ok: false, message: 'Something is off with that request.' };
  const viewer = await getViewer();
  if (!viewer.user) signIn(back);
  if (!serverFlags().paystack || !serverFlags().admin) return { ok: false, message: 'Payments are not switched on yet. Please check back soon.' };

  const sb = (await supabaseServer())!, s = await getSettings();
  const h = await headers();
  const pref: Currency = (fd.get('currency') === 'USD' || fd.get('currency') === 'NGN') ? (fd.get('currency') as Currency) : preferredCurrency(h.get('x-vercel-ip-country'), s.default_currency);

  const table = kind === 'book' ? 'books' : kind === 'bundle' ? 'bundles' : 'plans';
  const { data: item } = await sb.from(table).select('*').eq('id', id).maybeSingle();
  if (!item) return { ok: false, message: 'We could not find that item.' };

  let isPreorder = false;
  if (kind === 'book') {
    if (item.status === 'draft' || item.access !== 'paid') return { ok: false, message: 'This book is not for sale.' };
    isPreorder = item.status === 'preorder';
    const { data: own } = await sb.from('entitlements').select('book_id').eq('user_id', viewer.user!.id).eq('book_id', id).maybeSingle();
    if (own) return { ok: false, message: 'This book is already on your shelf.' };
  }
  if (kind === 'bundle' && !item.published) return { ok: false, message: 'This bundle is not for sale.' };
  if (kind === 'membership' && !item.active) return { ok: false, message: 'This plan is not open.' };

  const cur = chooseCurrency(item, pref);
  if (!cur) return { ok: false, message: 'No price has been set yet.' };
  const amount = priceIn(item, cur)!;
  if (amount <= 0) return { ok: false, message: 'This one is free. Add it from its page.' };

  const reference = paystack.newReference();
  const admin = supabaseAdmin();
  const { error } = await admin.from('orders').insert({
    reference, user_id: viewer.user!.id, email: viewer.user!.email, kind, currency: cur, amount, is_preorder: isPreorder,
    book_id: kind === 'book' ? id : null, bundle_id: kind === 'bundle' ? id : null, plan_id: kind === 'membership' ? id : null,
  });
  if (error) return { ok: false, message: 'We could not start the payment. Please try again.' };

  const plan = kind === 'membership' ? (cur === 'NGN' ? item.paystack_plan_ngn : item.paystack_plan_usd) : undefined;
  const res = await paystack.initialize({ email: viewer.user!.email, amount, currency: cur, reference, callback_url: `${siteUrl()}/checkout/return?back=${encodeURIComponent(back)}`, plan: plan || undefined, metadata: { kind, id } }).catch(() => null);
  if (!res?.status) {
    await admin.from('orders').update({ status: 'failed' }).eq('reference', reference);
    return { ok: false, message: res?.message || 'The payment service did not answer. Please try again.' };
  }
  redirect(res.data.authorization_url);
}

/** Adds a free book to the reader's shelf, then opens it. */
export async function claimFree(fd: FormData) {
  const id = String(fd.get('id')), slug = String(fd.get('slug'));
  if (!(await getViewer()).user) signIn(`/books/${slug}`);
  const sb = (await supabaseServer())!;
  await sb.rpc('claim_free_book', { p_book: id });
  revalidatePath('/bookshelf'); revalidatePath(`/books/${slug}`);
  redirect(`/read/${slug}`);
}

/* ------------------------------------------------------------------ wishlist and reviews */

export async function toggleWishlist(fd: FormData) {
  const id = String(fd.get('id')), slug = String(fd.get('slug'));
  const v = await getViewer();
  if (!v.user) signIn(`/books/${slug}`);
  const sb = (await supabaseServer())!;
  const { data: has } = await sb.from('wishlist').select('book_id').eq('user_id', v.user!.id).eq('book_id', id).maybeSingle();
  if (has) await sb.from('wishlist').delete().eq('user_id', v.user!.id).eq('book_id', id);
  else await sb.from('wishlist').insert({ user_id: v.user!.id, book_id: id });
  revalidatePath(`/books/${slug}`); revalidatePath('/bookshelf');
}

export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get('book_id')), slug = String(fd.get('slug'));
  const v = await getViewer();
  if (!v.user) signIn(`/books/${slug}`);
  const rating = Number(fd.get('rating'));
  if (!(rating >= 1 && rating <= 5)) return { ok: false, message: 'Please choose a star rating.' };
  const title = String(fd.get('title') ?? '').trim().slice(0, 120) || null, body = String(fd.get('body') ?? '').trim().slice(0, 4000) || null;
  const sb = (await supabaseServer())!;
  const { error } = await sb.from('reviews').upsert({ book_id: id, user_id: v.user!.id, rating, title, body }, { onConflict: 'book_id,user_id' });
  if (error) return { ok: false, message: 'We could not save your review. Please try again.' };
  revalidatePath(`/books/${slug}`);
  const s = await getSettings();
  return { ok: true, message: s.reviews_need_approval ? 'Thank you! Your review will show once the author approves it.' : 'Thank you! Your review is up.' };
}

export async function deleteReview(fd: FormData) {
  const id = String(fd.get('book_id')), slug = String(fd.get('slug'));
  const v = await getViewer();
  if (!v.user) return;
  await (await supabaseServer())!.from('reviews').delete().eq('book_id', id).eq('user_id', v.user.id);
  revalidatePath(`/books/${slug}`);
}

/* ------------------------------------------------------------------ account */

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const v = await getViewer();
  if (!v.user) signIn('/account');
  const name = String(fd.get('name') ?? '').trim().slice(0, 40);
  if (!name) return { ok: false, message: 'Please enter a name.' };
  const sb = (await supabaseServer())!;
  const a = await sb.from('members').update({ display_name: name, avatar_url: String(fd.get('avatar') ?? '').trim() || null }).eq('id', v.user!.id);
  const b = await sb.from('profiles').update({ email_updates: fd.get('email_updates') === 'on' }).eq('id', v.user!.id);
  revalidatePath('/', 'layout');
  return a.error || b.error ? { ok: false, message: 'We could not save that. Please try again.' } : { ok: true, message: 'Saved.' };
}

export async function markNotificationsSeen() {
  const v = await getViewer();
  if (!v.user) return;
  await (await supabaseServer())!.from('profiles').update({ notif_seen_at: new Date().toISOString() }).eq('id', v.user.id);
  revalidatePath('/bookshelf');
}

'use client';
import { useActionState, useState } from 'react';
import { submitReview } from '@/app/actions/reader';
import type { FormState } from '@/app/actions/public';

export default function ReviewForm({ bookId, slug, mine }: { bookId: string; slug: string; mine?: { rating: number; title: string | null; body: string | null } | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitReview, null);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  return (
    <form action={action} className="review-form card flat stack" style={{ ['--gap' as string]: '14px' }}>
      <h3 className="h3">{mine ? 'Change your review' : 'Write a review'}</h3>
      <input type="hidden" name="book_id" value={bookId} /><input type="hidden" name="slug" value={slug} /><input type="hidden" name="rating" value={rating} />
      <div role="radiogroup" aria-label="Your rating" className="pick-stars">
        {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>★</button>)}
      </div>
      <div className="field"><label htmlFor="rt">Headline (optional)</label><input id="rt" name="title" maxLength={120} defaultValue={mine?.title ?? ''} /></div>
      <div className="field"><label htmlFor="rb">Your thoughts (optional)</label><textarea id="rb" name="body" maxLength={4000} defaultValue={mine?.body ?? ''} placeholder="No spoilers, please." /></div>
      <button className="btn" disabled={pending || !rating}>{pending ? 'Saving…' : 'Post review'}</button>
      {state && <p className={`form-msg ${state.ok ? 'ok' : 'err'}`} role="status">{state.message}</p>}
    </form>
  );
}

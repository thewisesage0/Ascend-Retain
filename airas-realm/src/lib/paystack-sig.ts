import { createHmac, timingSafeEqual } from 'node:crypto';

/** Paystack signs every webhook: HMAC-SHA512 of the raw body with your secret key, sent in x-paystack-signature. */
export function verifyPaystackSignature(rawBody: string, signature: string | null | undefined, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac('sha512', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(signature.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

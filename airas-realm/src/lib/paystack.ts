import 'server-only';

const API = 'https://api.paystack.co';
const key = () => { const k = process.env.PAYSTACK_SECRET_KEY; if (!k) throw new Error('PAYSTACK_SECRET_KEY is not set'); return k; };

async function call<T>(path: string, init?: RequestInit): Promise<{ status: boolean; message: string; data: T }> {
  const r = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json', ...(init?.headers ?? {}) }, cache: 'no-store' });
  const j = await r.json().catch(() => ({ status: false, message: `Paystack answered ${r.status}`, data: null }));
  return j;
}

export type Init = { authorization_url: string; access_code: string; reference: string };

/** Starts a payment. `amount` is in the smallest unit (kobo or cents). Give `plan` to start a subscription. */
export async function initialize(o: { email: string; amount: number; currency: 'NGN' | 'USD'; reference: string; callback_url: string; plan?: string; metadata?: Record<string, unknown> }) {
  return call<Init>('/transaction/initialize', { method: 'POST', body: JSON.stringify(o) });
}

export type Verified = { status: string; reference: string; amount: number; currency: string; customer?: { email?: string; customer_code?: string }; plan?: { plan_code?: string } | null; metadata?: unknown };
export const verify = (reference: string) => call<Verified>(`/transaction/verify/${encodeURIComponent(reference)}`);

/** Lets a member stop a subscription from the account page. */
export async function disableSubscription(code: string, emailToken: string) {
  return call<unknown>('/subscription/disable', { method: 'POST', body: JSON.stringify({ code, token: emailToken }) });
}
export const fetchSubscription = (code: string) => call<{ email_token: string; status: string; next_payment_date?: string; customer?: { customer_code?: string } }>(`/subscription/${encodeURIComponent(code)}`);

export const newReference = () => `ar_${Date.now().toString(36)}${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

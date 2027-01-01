export type Currency = 'NGN' | 'USD';

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'untitled';

/** 250000 kobo -> "₦2,500". 399 cents -> "$3.99". */
export function money(minor: number, cur: Currency): string {
  const major = minor / 100;
  return new Intl.NumberFormat(cur === 'NGN' ? 'en-NG' : 'en-US', {
    style: 'currency', currency: cur, maximumFractionDigits: minor % 100 === 0 ? 0 : 2, minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(major);
}

/** "2500" or "2,500.50" (what she types) -> minor units. Empty -> null. */
export function toMinor(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const raw = String(input).replace(/[,\s₦$]/g, '');
  if (raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** minor units -> what she sees in an input. */
export const fromMinor = (minor: number | null | undefined): string =>
  minor === null || minor === undefined ? '' : (minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2));

export const wordCount = (s: string) => (s.trim().match(/\S+/g) || []).length;
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 230));

export type Priced = { price_ngn: number | null; price_usd: number | null };

/** The price in one currency, or null when she has not set one. */
export const priceIn = (p: Priced, cur: Currency): number | null => (cur === 'NGN' ? p.price_ngn : p.price_usd);

/** Pick the currency to charge: the reader's preference if that price exists, else whatever is set. */
export function chooseCurrency(p: Priced, preferred: Currency): Currency | null {
  if (priceIn(p, preferred) !== null) return preferred;
  const other: Currency = preferred === 'NGN' ? 'USD' : 'NGN';
  return priceIn(p, other) !== null ? other : null;
}

/** Nigerian visitors see naira first; everyone else sees dollars first. */
export const preferredCurrency = (country: string | null | undefined, fallback: Currency = 'NGN'): Currency =>
  country ? (country.toUpperCase() === 'NG' ? 'NGN' : 'USD') : fallback;

export const shortDate = (d: string | Date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));
export const longDate = (d: string | Date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d));

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '·';

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** "Chapter 3" style number in words for folios: 1 -> "One". */
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
export const numberWord = (n: number) => WORDS[n] ?? String(n);
export const pad2 = (n: number) => String(n).padStart(2, '0');

export const stripMd = (s: string) => s.replace(/[*_`#>~]|\[(.*?)\]\(.*?\)/g, '$1').replace(/\s+/g, ' ').trim();
export const excerpt = (s: string | null | undefined, n = 160) => {
  const t = stripMd(s ?? ''); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
};

/** Only ever send people to a page on this site. */
export const safeNext = (n: unknown, fallback = '/bookshelf') => { const s = String(n ?? ''); return s.startsWith('/') && !s.startsWith('//') && !s.includes('\\') ? s : fallback; };

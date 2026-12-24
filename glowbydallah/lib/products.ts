// Shared product types and helpers. The products themselves live in Supabase and are edited at /admin.

export const FEELS = ["dry", "oily", "sensitive", "balanced"] as const;
export const GOALS = ["glow", "calm", "clear", "soft"] as const;
export type Feel = (typeof FEELS)[number];
export type Goal = (typeof GOALS)[number];

/** A row of the products table. */
export type Row = {
  id: string; word: string; name: string; kind: string; size: string;
  /** Whole naira. */
  price: number;
  line: string; about: string; how: string; ingredients: string[]; good_for: string[]; image: string;
  /** Hero and card colours, light to deep. */
  world: string[];
  stock: number; active: boolean; in_hero: boolean; sort: number;
  /** 1 cleanse, 2 mist, 3 treat, 4 moisturise, 5 body. */
  routine_step: number | null;
};
export type Product = Row;
export type Settings = { delivery_fee: number; free_delivery_from: number; listed: boolean };
export type Shop = { products: Product[]; settings: Settings };

export const CURRENCY = "NGN";
export const MAX_EACH = 20;

export const getProduct = (shop: Shop, id: string) => shop.products.find((p) => p.id === id);
export const byStep = (shop: Shop, step: number) => shop.products.find((p) => p.routine_step === step);
export const heroProducts = (shop: Shop) => {
  const picked = shop.products.filter((p) => p.in_hero);
  return picked.length ? picked : shop.products.slice(0, 5);
};
/** The most of one product a shopper can put in the bag. */
export const limit = (p: Product) => Math.min(MAX_EACH, p.stock);

export const money = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 }).format(n);

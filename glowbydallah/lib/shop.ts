import { DELIVERY_FEE, FREE_DELIVERY_FROM, getProduct, products, type Product } from "./products.ts";

export type Line = { id: string; quantity: number };
export type Quote = {
  lines: { id: string; name: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number;
  delivery: number;
  total: number;
};

export class ShopError extends Error {}

/** Prices always come from the catalogue, never from the browser or the AI. */
export function quote(items: Line[]): Quote {
  const merged = new Map<string, number>();
  for (const { id, quantity } of items) merged.set(id, (merged.get(id) ?? 0) + quantity);
  if (!merged.size) throw new ShopError("The bag is empty.");

  const lines = [...merged].map(([id, quantity]) => {
    const p = getProduct(id);
    if (!p) throw new ShopError(`There is no product called "${id}".`);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20)
      throw new ShopError("Choose between 1 and 20 of each product.");
    return { id, name: p.name, quantity, unitPrice: p.price, total: p.price * quantity };
  });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  return { lines, subtotal, delivery, total: subtotal + delivery };
}

export function searchProducts(q: { query?: string; maxPrice?: number }): Product[] {
  const words = (q.query ?? "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  return products
    .filter((p) => q.maxPrice === undefined || p.price <= q.maxPrice)
    .map((p) => {
      const text = [p.name, p.kind, p.about, p.line, ...p.ingredients, ...p.goodFor].join(" ").toLowerCase();
      return { p, score: words.filter((w) => text.includes(w)).length };
    })
    .filter(({ score }) => !words.length || score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ p }) => p);
}

export const FEELS = ["dry", "oily", "sensitive", "balanced"] as const;
export const GOALS = ["glow", "calm", "clear", "soft"] as const;
export type Feel = (typeof FEELS)[number];
export type Goal = (typeof GOALS)[number];

/** Simple matching rules. Not a skin analysis and not medical advice. */
export function routine(feel: Feel, goal: Goal): { product: Product; why: string }[] {
  const pick = (id: string, why: string) => ({ product: getProduct(id)!, why });
  const out = [
    pick("petal-wash", feel === "oily" ? "Lifts oil without that tight feeling." : "A soft clean first, so the rest can sink in."),
  ];
  if (goal === "glow" || goal === "clear" || feel === "dry")
    out.push(pick("dew-drop", feel === "oily" ? "Light water, no weight." : "A drink of water for thirsty skin."));
  if (goal === "calm" || feel === "oily" || feel === "sensitive")
    out.push(pick("halo-mist", "A cool, gentle reset during the day."));
  if (feel !== "oily" || goal === "soft") out.push(pick("cloud-cream", "Keeps all of that softness in."));
  if (goal === "soft") out.push(pick("silk-balm", "Carries the softness below your chin."));
  return out;
}

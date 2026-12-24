import { getProduct, limit, type Feel, type Goal, type Product, type Shop } from "./products.ts";

export type Line = { id: string; quantity: number };
export type Quote = {
  lines: { id: string; name: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number;
  delivery: number;
  total: number;
};

export class ShopError extends Error {}

/** Drops products that are gone or sold out, and lowers quantities to what is left. */
export const tidy = (shop: Shop, items: Line[]): Line[] =>
  items.flatMap(({ id, quantity }) => {
    const p = getProduct(shop, id);
    const n = p && Number.isInteger(quantity) ? Math.min(quantity, limit(p)) : 0;
    return n > 0 ? [{ id, quantity: n }] : [];
  });

/** The total shown in the bag. The database works it out again when the order is placed. */
export function quote({ products, settings }: Shop, items: Line[]): Quote {
  const lines = items.map(({ id, quantity }) => {
    const p = products.find((x) => x.id === id)!;
    return { id, name: p.name, quantity, unitPrice: p.price, total: p.price * quantity };
  });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const delivery = subtotal >= settings.free_delivery_from ? 0 : settings.delivery_fee;
  return { lines, subtotal, delivery, total: subtotal + delivery };
}

export function searchProducts(shop: Shop, q: { query?: string; maxPrice?: number }): Product[] {
  const words = (q.query ?? "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  return shop.products
    .filter((p) => q.maxPrice === undefined || p.price <= q.maxPrice)
    .map((p) => {
      const text = [p.name, p.kind, p.about, p.line, ...p.ingredients, ...p.good_for].join(" ").toLowerCase();
      return { p, score: words.filter((w) => text.includes(w)).length };
    })
    .filter(({ score }) => !words.length || score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ p }) => p);
}

const WHY = ["", "A soft clean first, so the rest can sink in.", "A cool, gentle reset during the day.", "The step your skin will notice most.", "Keeps all of that softness in.", "Carries the softness below your chin."];

/** Simple matching on the tags set in the admin page. Not a skin analysis and not medical advice. */
export function routine(shop: Shop, feel: Feel, goal: Goal): { product: Product; why: string }[] {
  const score = (p: Product) => (p.good_for.includes(goal) ? 2 : 0) + (p.good_for.includes(feel) ? 1 : 0);
  const best = [1, 2, 3, 4, 5].flatMap((step) => {
    const [top] = shop.products.filter((p) => p.routine_step === step && p.stock > 0).sort((a, b) => score(b) - score(a));
    return top ? [top] : [];
  });
  // Cleansing suits everyone. Everything else has to match an answer.
  let picks = best.filter((p) => p.routine_step === 1 || score(p) > 0);
  if (picks.length < 2) picks = best.slice(0, 2);
  return picks.map((product) => ({ product, why: WHY[product.routine_step!] }));
}

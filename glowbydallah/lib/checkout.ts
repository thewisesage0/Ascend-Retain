import { CURRENCY } from "./products.ts";
import { quote, ShopError, type Line, type Quote } from "./shop.ts";

export type Customer = { name: string; email: string; phone: string; address: string };
export type Order = { reference: string; url: string; demo: boolean; quote: Quote };
export type OrderStatus = { state: "paid" | "pending" | "failed" | "demo" | "unknown"; total?: number };

export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production") return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

const key = () => process.env.PAYSTACK_SECRET_KEY;
export const isDemo = () => !key();

export async function createOrder(items: Line[], customer: Customer, channel: "website" | "ai-chat"): Promise<Order> {
  const q = quote(items);
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 20);

  if (isDemo()) {
    const bag = q.lines.map((l) => `${l.id}:${l.quantity}`).join(",");
    return { reference: `demo-${id}`, demo: true, quote: q, url: `${siteUrl()}/checkout/demo?ref=demo-${id}&bag=${bag}` };
  }

  const reference = `glow-${id}`;
  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify({
      email: customer.email,
      amount: q.total * 100, // kobo
      currency: CURRENCY,
      reference,
      callback_url: `${siteUrl()}/order`,
      metadata: {
        channel,
        items: q.lines.map(({ id, quantity }) => ({ id, quantity })),
        custom_fields: [
          { display_name: "Order", variable_name: "order", value: q.lines.map((l) => `${l.quantity} x ${l.name}`).join(", ") },
          { display_name: "Name", variable_name: "name", value: customer.name },
          { display_name: "Phone", variable_name: "phone", value: customer.phone },
          { display_name: "Deliver to", variable_name: "address", value: customer.address },
          { display_name: "Ordered from", variable_name: "channel", value: channel },
        ],
      },
    }),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body?.status) {
    console.error("paystack initialize failed", res?.status, body?.message);
    throw new ShopError("The payment page did not open. No money was taken. Please try again.");
  }
  return { reference, demo: false, quote: q, url: body.data.authorization_url };
}

export async function orderStatus(reference: string): Promise<OrderStatus> {
  if (/^demo-[a-f0-9]{20}$/.test(reference)) return { state: "demo" };
  if (!/^glow-[a-f0-9]{20}$/.test(reference) || isDemo()) return { state: "unknown" };
  const res = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
    headers: { Authorization: `Bearer ${key()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body?.status) return { state: "unknown" };
  const s = body.data.status as string;
  return {
    state: s === "success" ? "paid" : s === "failed" || s === "reversed" ? "failed" : "pending",
    total: body.data.amount / 100,
  };
}

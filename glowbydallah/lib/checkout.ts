import { connect, publicKey } from "./db.ts";
import { CURRENCY } from "./products.ts";
import { ShopError, type Line, type Quote } from "./shop.ts";

export type Customer = { name: string; email: string; phone: string; address: string };
export type Order = { reference: string; url: string; demo: boolean; quote: Quote };
export type OrderStatus = { state: "paid" | "pending" | "failed" | "demo" | "unknown"; total?: number; /** paid, packed, shipped, delivered or cancelled. */ progress?: string };
type Summary = Quote & { status: string; demo: boolean };

export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production") return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

const paystackKey = () => process.env.PAYSTACK_SECRET_KEY;
/** Real money needs both keys: one to take the payment, one to record it. */
export const isDemo = () => !paystackKey() || !process.env.SUPABASE_SECRET_KEY;

async function paystack(path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.paystack.co/transaction/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${paystackKey()}`, "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  return { ok: !!res?.ok && !!body?.status, code: res?.status, body };
}

/** Saves the order, then opens a payment page for it. The database sets the prices and checks the stock. */
export async function createOrder(items: Line[], customer: Customer, channel: "website" | "ai-chat", token?: string): Promise<Order> {
  const demo = isDemo();
  const place = (t?: string) => connect(publicKey(), undefined, t).rpc("place_order", { p_items: items, p_customer: customer, p_channel: channel, p_demo: demo });
  let { data, error } = await place(token);
  // An expired login must not stop a sale. The order goes through as a guest order.
  if (token && error?.code?.startsWith("PGRST30")) ({ data, error } = await place());
  if (error) {
    if (error.code === "GB001") throw new ShopError(error.message);
    console.error("place_order failed", error.code, error.message);
    throw new ShopError("We could not save your order. No money was taken. Please try again.");
  }
  const { reference, ...quote } = data as Quote & { reference: string };
  if (demo) return { reference, demo, quote, url: `${siteUrl()}/checkout/demo?ref=${reference}` };

  const { ok, code, body } = await paystack("initialize", {
    method: "POST",
    body: JSON.stringify({
      email: customer.email,
      amount: quote.total * 100, // kobo
      currency: CURRENCY,
      reference,
      callback_url: `${siteUrl()}/order`,
      metadata: {
        custom_fields: [
          { display_name: "Order", variable_name: "order", value: quote.lines.map((l) => `${l.quantity} x ${l.name}`).join(", ") },
          { display_name: "Name", variable_name: "name", value: customer.name },
          { display_name: "Phone", variable_name: "phone", value: customer.phone },
        ],
      },
    }),
  });
  if (!ok) {
    console.error("paystack initialize failed", code, body?.message);
    throw new ShopError("The payment page did not open. No money was taken. Please try again.");
  }
  return { reference, demo, quote, url: body.data.authorization_url };
}

export async function orderSummary(reference: string): Promise<Summary | null> {
  if (!/^(demo|glow)-[a-f0-9]{24}$/.test(reference)) return null;
  const { data, error } = await connect(publicKey()).rpc("order_summary", { p_reference: reference });
  if (error) throw new Error(`Could not read the order: ${error.message}`);
  return data as Summary | null;
}

/** Asks Paystack about a payment and, if it went through, marks the order paid and lowers the stock. Safe to repeat. */
export async function settle(reference: string): Promise<"paid" | "pending" | "failed" | "unknown"> {
  if (isDemo()) return "unknown";
  const { ok, body } = await paystack(`verify/${encodeURIComponent(reference)}`);
  if (!ok) return "pending"; // Paystack does not know it yet, or did not answer.
  const { status, amount, currency } = body.data;
  if (status === "failed" || status === "reversed") return "failed";
  if (status !== "success") return "pending";
  if (currency !== CURRENCY) { console.error("payment in the wrong currency", reference, currency); return "unknown"; }
  const { data, error } = await connect(process.env.SUPABASE_SECRET_KEY!).rpc("confirm_order", { p_reference: reference, p_amount_kobo: amount });
  if (error) throw new Error(`Paid order ${reference} was not recorded: ${error.message}`);
  if (data === "unknown" || data === "wrong-amount") { console.error("payment needs a look", reference, data); return "unknown"; }
  return "paid";
}

export async function orderStatus(reference: string): Promise<OrderStatus> {
  const o = await orderSummary(reference);
  if (!o) return { state: "unknown" };
  if (o.demo) return { state: "demo", total: o.total };
  if (!["pending", "cancelled"].includes(o.status)) return { state: "paid", total: o.total, progress: o.status };
  return { state: await settle(reference), total: o.total };
}

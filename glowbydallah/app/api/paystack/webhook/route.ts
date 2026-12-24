import { createHmac, timingSafeEqual } from "node:crypto";
import { alertPaid } from "@/lib/alert";
import { settle } from "@/lib/checkout";

/** Paystack calls this after a payment, so an order is recorded even if the shopper closes the page. */
export async function POST(req: Request) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return new Response("Not set up", { status: 503 });
  const raw = await req.text();
  const want = createHmac("sha512", key).update(raw).digest();
  const got = Buffer.from(req.headers.get("x-paystack-signature") ?? "", "hex");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return new Response("Bad signature", { status: 401 });

  const event = JSON.parse(raw);
  // An error here returns a 500, and Paystack tries again later.
  if (event.event === "charge.success" && /^glow-[a-f0-9]{24}$/.test(event.data?.reference)) {
    if ((await settle(event.data.reference)) === "paid") await alertPaid(event.data.reference);
  }
  return new Response("ok");
}

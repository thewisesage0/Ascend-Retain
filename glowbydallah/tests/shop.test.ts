import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { alertEmail, alertPaid } from "../lib/alert.ts";
import { emailCode } from "../lib/login.ts";
import { createOrder, orderStatus } from "../lib/checkout.ts";
import { byStep, FEELS, GOALS, heroProducts, type Product, type Shop } from "../lib/products.ts";
import { quote, routine, searchProducts, tidy } from "../lib/shop.ts";

const make = (id: string, price: number, routine_step: number | null, good_for: string[], more: Partial<Product> = {}): Product => ({
  id, price, routine_step, good_for, word: "glow", name: id, kind: "", size: "", line: "", about: "", how: "", ingredients: [], image: "/x.webp",
  world: ["#fff", "#fff", "#fff"], stock: 20, active: true, in_hero: true, sort: 1, ...more,
});
const shop: Shop = {
  settings: { delivery_fee: 3500, free_delivery_from: 60000, listed: false },
  products: [
    make("dew-drop", 18500, 3, ["dry", "glow", "clear"], { kind: "Hydrating serum" }),
    make("cloud-cream", 21000, 4, ["dry", "sensitive", "balanced", "soft"]),
    make("petal-wash", 14000, 1, ["oily", "clear", "balanced"]),
    make("halo-mist", 12500, 2, ["oily", "sensitive", "calm"], { stock: 2 }),
    make("full-glow", 72000, null, [], { in_hero: false }),
  ],
};
const customer = { name: "Ada Test", email: "ada@example.com", phone: "08000000000", address: "1 Test Street, Lagos" };
const hex = "a".repeat(24);
const placed = { lines: [{ id: "dew-drop", name: "Dew Drop", quantity: 2, unitPrice: 18500, total: 37000 }], subtotal: 37000, delivery: 3500, total: 40500 };

/** Stands in for Supabase and Paystack. Each entry answers requests whose address contains its key. */
function fake(t: test.TestContext, answers: Record<string, unknown>) {
  const calls: { url: string; body: any }[] = [];
  t.mock.method(globalThis, "fetch", async (u: string | URL, init?: RequestInit) => {
    const url = String(u), hit = Object.keys(answers).find((k) => url.includes(k));
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
    assert.ok(hit, `unexpected request to ${url}`);
    const a = answers[hit];
    return a instanceof Response ? a : Response.json(a);
  });
  return calls;
}
const live = () => { process.env.PAYSTACK_SECRET_KEY = "placeholder"; process.env.SUPABASE_SECRET_KEY = "placeholder"; };
beforeEach(() => {
  delete process.env.PAYSTACK_SECRET_KEY; delete process.env.SUPABASE_SECRET_KEY; delete process.env.RESEND_API_KEY;
  process.env.ALERT_FROM = "Shop <orders@example.com>";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.example.com"; process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public";
});

test("adds delivery to small orders and drops it on big ones", () => {
  assert.equal(quote(shop, [{ id: "dew-drop", quantity: 1 }]).total, 22000);
  assert.equal(quote(shop, [{ id: "full-glow", quantity: 1 }]).total, 72000);
});

test("the bag drops missing items and never holds more than the stock", () => {
  assert.deepEqual(tidy(shop, [{ id: "gone", quantity: 1 }, { id: "halo-mist", quantity: 9 }, { id: "dew-drop", quantity: 99 }, { id: "petal-wash", quantity: -1 }]),
    [{ id: "halo-mist", quantity: 2 }, { id: "dew-drop", quantity: 20 }]);
});

test("search respects need and budget", () => {
  assert.equal(searchProducts(shop, { query: "serum for dry skin" })[0].id, "dew-drop");
  assert.ok(searchProducts(shop, { maxPrice: 15000 }).every((p) => p.price <= 15000));
  assert.equal(searchProducts(shop, {}).length, 5);
});

test("every quiz answer gives a routine in order, without repeats or sold-out items", () => {
  const sold = { ...shop, products: shop.products.map((p) => (p.id === "halo-mist" ? { ...p, stock: 0 } : p)) };
  for (const f of FEELS) for (const g of GOALS) {
    const steps = routine(shop, f, g).map((r) => r.product.routine_step!);
    assert.ok(steps.length >= 2 && steps.every((s, i) => !i || s > steps[i - 1]), `${f}/${g}`);
    assert.ok(routine(sold, f, g).every((r) => r.product.id !== "halo-mist"));
  }
  assert.deepEqual(routine({ ...shop, products: [] }, "dry", "glow"), []);
});

test("the page still has a slideshow if no product is chosen for it", () => {
  assert.equal(heroProducts(shop).length, 4);
  assert.equal(heroProducts({ ...shop, products: shop.products.map((p) => ({ ...p, in_hero: false })) }).length, 5);
  assert.equal(byStep(shop, 5), undefined);
});

test("test mode saves a test order and never calls Paystack, even with only one key", async (t) => {
  process.env.PAYSTACK_SECRET_KEY = "placeholder";
  const calls = fake(t, { "rpc/place_order": { reference: `demo-${hex}`, ...placed } });
  const o = await createOrder([{ id: "dew-drop", quantity: 2 }], customer, "website");
  assert.ok(o.demo && o.url.endsWith(`/checkout/demo?ref=demo-${hex}`));
  assert.equal(calls[0].body.p_demo, true);
});

test("live mode charges the database total in kobo", async (t) => {
  live();
  const calls = fake(t, { "rpc/place_order": { reference: `glow-${hex}`, ...placed }, "transaction/initialize": { status: true, data: { authorization_url: "https://checkout.paystack.com/x" } } });
  const o = await createOrder([{ id: "dew-drop", quantity: 2 }], customer, "ai-chat");
  assert.equal(calls[1].body.amount, 40500 * 100);
  assert.equal(calls[1].body.reference, `glow-${hex}`);
  assert.equal(o.url, "https://checkout.paystack.com/x");
});

test("shop problems reach the shopper, and other errors stay vague", async (t) => {
  t.mock.method(console, "error", () => {});
  fake(t, { "rpc/place_order": Response.json({ code: "GB001", message: "Only 1 of Dew Drop left." }, { status: 400 }) });
  await assert.rejects(createOrder([{ id: "dew-drop", quantity: 2 }], customer, "website"), /Only 1 of Dew Drop left/);
  t.mock.restoreAll();
  t.mock.method(console, "error", () => {});
  live();
  fake(t, { "rpc/place_order": { reference: `glow-${hex}`, ...placed }, "transaction/initialize": Response.json({ status: false, message: "Invalid key" }, { status: 401 }) });
  await assert.rejects(createOrder([{ id: "dew-drop", quantity: 1 }], customer, "website"), /No money was taken/);
});

test("an order is paid only after Paystack says so and the database accepts the amount", async (t) => {
  live();
  t.mock.method(console, "error", () => {});
  const order = { ...placed, status: "pending", demo: false };
  const verify = (data: object) => ({ status: true, data: { status: "success", amount: 4050000, currency: "NGN", ...data } });
  const state = async (v: unknown, confirm = "paid") => {
    const m = fake(t, { "rpc/order_summary": order, "transaction/verify": v, "rpc/confirm_order": Response.json(confirm) });
    const s = (await orderStatus(`glow-${hex}`)).state;
    (globalThis.fetch as any).mock.restore();
    return [s, m.some((c) => c.url.includes("confirm_order"))];
  };
  assert.deepEqual(await state(verify({})), ["paid", true]);
  assert.deepEqual(await state(verify({ status: "abandoned" })), ["pending", false]);
  assert.deepEqual(await state(verify({ status: "failed" })), ["failed", false]);
  assert.deepEqual(await state(verify({ currency: "USD" })), ["unknown", false]);
  assert.deepEqual(await state(verify({ amount: 100 }), "wrong-amount"), ["unknown", true]);
  assert.equal((await orderStatus("glow-not-real")).state, "unknown");
});

const paid = { reference: `glow-${hex}`, ...customer, note: "", channel: "website", items: placed.lines, delivery: 3500, total: 40500 };

test("a paid order emails the admins once, then is marked as sent", async (t) => {
  live(); process.env.RESEND_API_KEY = "placeholder";
  const calls = fake(t, { "rpc/order_to_alert": { order: paid, to: ["owner@example.com"] }, "api.resend.com": { id: "1" }, "rest/v1/orders": [] });
  await alertPaid(paid.reference);
  assert.deepEqual(calls[1].body.to, ["owner@example.com"]);
  assert.equal(calls[1].body.reply_to, customer.email);
  assert.ok(calls[2].url.includes(paid.reference) && calls[2].body.alerted_at);
});

test("an alert already sent is not sent again, and a failed one is not marked as sent", async (t) => {
  live(); process.env.RESEND_API_KEY = "placeholder";
  assert.equal((fake(t, { "rpc/order_to_alert": Response.json(null) }), await alertPaid(paid.reference)), undefined);
  (globalThis.fetch as any).mock.restore();
  const calls = fake(t, { "rpc/order_to_alert": { order: paid, to: ["owner@example.com"] }, "api.resend.com": Response.json({}, { status: 500 }) });
  await assert.rejects(alertPaid(paid.reference), /Resend answered 500/);
  assert.equal(calls.length, 2);
});

test("customer text cannot add code to the alert or break its subject", () => {
  const m = alertEmail({ ...paid, name: "Ada\n<b>x</b>", address: '<img src=x onerror="hi">' });
  assert.ok(!m.html.includes("<img") && !m.html.includes("<b>x") && !m.subject.includes("\n"));
});

test("a login code is made by Supabase and emailed only to that address", async (t) => {
  live(); process.env.RESEND_API_KEY = "placeholder";
  const calls = fake(t, { "rpc/may_send_code": Response.json("ok"), "admin/generate_link": { id: "u", email: "ada@example.com", email_otp: "123456", action_link: "x", hashed_token: "x", redirect_to: "x", verification_type: "magiclink" }, "api.resend.com": { id: "1" } });
  assert.equal(await emailCode(" Ada@Example.com ", "1.2.3.4"), null);
  assert.equal(calls[0].body.p_email, "ada@example.com");
  assert.ok(!JSON.stringify(calls[0].body).includes("1.2.3.4"));
  assert.deepEqual(calls[2].body.to, ["ada@example.com"]);
  assert.ok(calls[2].body.text.includes("123456"));
});

test("no code goes out over the limit, for a bad address, or before setup", async (t) => {
  t.mock.method(console, "error", () => {});
  assert.match((await emailCode("ada@example.com", "x"))!, /not switched on/);
  live(); process.env.RESEND_API_KEY = "placeholder";
  const calls = fake(t, { "rpc/may_send_code": Response.json("limit") });
  assert.match((await emailCode("ada@example.com", "x"))!, /Too many/);
  assert.match((await emailCode("not an email", "x"))!, /check that email/);
  assert.equal(calls.length, 1);
});

test("an expired login still lets the order through as a guest", async (t) => {
  const seen: (string | null)[] = [];
  t.mock.method(globalThis, "fetch", async (_u: string, init: RequestInit) => {
    const auth = new Headers(init.headers).get("authorization");
    seen.push(auth);
    return auth === "Bearer old" ? Response.json({ code: "PGRST303", message: "JWT expired" }, { status: 401 }) : Response.json({ reference: `demo-${hex}`, ...placed });
  });
  assert.ok((await createOrder([{ id: "dew-drop", quantity: 2 }], customer, "website", "old")).demo);
  assert.equal(seen.length, 2);
  assert.notEqual(seen[1], "Bearer old");
});

test("a paid order also says how far along it is", async (t) => {
  fake(t, { "rpc/order_summary": { ...placed, status: "shipped", demo: false } });
  assert.deepEqual(await orderStatus(`glow-${hex}`), { state: "paid", total: 40500, progress: "shipped" });
});

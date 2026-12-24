import assert from "node:assert/strict";
import test from "node:test";
import { createOrder, orderStatus } from "../lib/checkout.ts";
import { FEELS, GOALS, quote, routine, searchProducts } from "../lib/shop.ts";

const customer = { name: "Ada Test", email: "ada@example.com", phone: "08000000000", address: "1 Test Street, Lagos" };

test("adds delivery to small orders and drops it on big ones", () => {
  assert.deepEqual([quote([{ id: "dew-drop", quantity: 1 }]).delivery, quote([{ id: "dew-drop", quantity: 1 }]).total], [3500, 22000]);
  assert.equal(quote([{ id: "full-glow", quantity: 1 }]).total, 72000);
});

test("merges repeated lines and rejects bad ones", () => {
  assert.equal(quote([{ id: "dew-drop", quantity: 1 }, { id: "dew-drop", quantity: 2 }]).lines[0].quantity, 3);
  assert.throws(() => quote([]));
  assert.throws(() => quote([{ id: "nope", quantity: 1 }]));
  assert.throws(() => quote([{ id: "dew-drop", quantity: -1 }]));
  assert.throws(() => quote([{ id: "dew-drop", quantity: 15 }, { id: "dew-drop", quantity: 15 }]));
});

test("search respects need and budget", () => {
  assert.equal(searchProducts({ query: "serum for dry skin" })[0].id, "dew-drop");
  assert.ok(searchProducts({ maxPrice: 15000 }).every((p) => p.price <= 15000));
  assert.equal(searchProducts({}).length, 6);
});

test("every quiz answer gives a routine without repeats", () => {
  for (const f of FEELS) for (const g of GOALS) {
    const ids = routine(f, g).map((r) => r.product.id);
    assert.ok(ids.length >= 2 && new Set(ids).size === ids.length, `${f}/${g}`);
  }
});

test("without a key, checkout is a demo and never calls Paystack", async (t) => {
  delete process.env.PAYSTACK_SECRET_KEY;
  t.mock.method(globalThis, "fetch", () => assert.fail("must not call the network"));
  const o = await createOrder([{ id: "dew-drop", quantity: 1 }], customer, "website");
  assert.ok(o.demo && o.url.includes("/checkout/demo"));
  assert.equal((await orderStatus(o.reference)).state, "demo");
});

test("with a key, Paystack gets the catalogue price in kobo", async (t) => {
  process.env.PAYSTACK_SECRET_KEY = "placeholder";
  let sent: any;
  t.mock.method(globalThis, "fetch", async (_u: string, init: RequestInit) => {
    sent = JSON.parse(init.body as string);
    return Response.json({ status: true, data: { authorization_url: "https://checkout.paystack.com/x" } });
  });
  const o = await createOrder([{ id: "dew-drop", quantity: 2 }], customer, "ai-chat");
  assert.equal(sent.amount, (18500 * 2 + 3500) * 100);
  assert.equal(sent.reference, o.reference);
  assert.equal(o.url, "https://checkout.paystack.com/x");
  delete process.env.PAYSTACK_SECRET_KEY;
});

test("a Paystack error becomes a friendly message", async (t) => {
  process.env.PAYSTACK_SECRET_KEY = "placeholder";
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => Response.json({ status: false, message: "Invalid key" }, { status: 401 }));
  await assert.rejects(createOrder([{ id: "dew-drop", quantity: 1 }], customer, "website"), /No money was taken/);
  delete process.env.PAYSTACK_SECRET_KEY;
});

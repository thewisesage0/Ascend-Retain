import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { createOrder, isDemo, orderStatus, siteUrl } from "@/lib/checkout";
import { loadShop } from "@/lib/db";
import { FEELS, getProduct, GOALS, money, type Product } from "@/lib/products";
import { canLogin } from "@/lib/login";
import { customerSchema, itemsSchema } from "@/lib/schema";
import { routine, searchProducts, ShopError } from "@/lib/shop";

const view = (p: Product) => ({
  id: p.id, name: p.name, type: p.kind, size: p.size, price: money(p.price), about: p.about,
  how_to_use: p.how, key_ingredients: p.ingredients, image: new URL(p.image, siteUrl()).href,
  in_stock: p.stock > 0, ...(p.stock > 0 && p.stock <= 5 ? { only_left: p.stock } : {}),
});
const reply = (data: Record<string, unknown>) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  structuredContent: data,
});
const fail = (text: string) => ({ isError: true, content: [{ type: "text" as const, text }] });
const readOnly = { readOnlyHint: true, openWorldHint: false };

const handler = createMcpHandler(
  (server) => {
    server.registerTool("search_products", {
      title: "Search Petalune products",
      description: "Find Petalune skincare by need, ingredient or budget. Leave query empty to list everything.",
      inputSchema: z.object({
        query: z.string().max(120).optional().describe("Words such as: dry skin serum"),
        max_price: z.number().positive().optional().describe("Highest price in naira"),
      }),
      annotations: readOnly,
    }, async ({ query, max_price }) => reply({ products: searchProducts(await loadShop(), { query, maxPrice: max_price }).map(view) }));

    server.registerTool("get_product", {
      title: "Get one product",
      description: "Full details for one Petalune product.",
      inputSchema: z.object({ id: z.string() }),
      annotations: readOnly,
    }, async ({ id }) => {
      const p = getProduct(await loadShop(), id);
      return p ? reply(view(p)) : fail(`No product with the id "${id}". Use search_products to see the ids.`);
    });

    server.registerTool("recommend_routine", {
      title: "Suggest a routine",
      description: "Suggest a simple routine from how the shopper's skin feels and what they want. General shopping guidance, not medical advice.",
      inputSchema: z.object({ skin_feels: z.enum(FEELS), wants: z.enum(GOALS) }),
      annotations: readOnly,
    }, async ({ skin_feels, wants }) =>
      reply({ routine: routine(await loadShop(), skin_feels, wants).map(({ product, why }) => ({ ...view(product), why })) }));

    server.registerTool("create_checkout", {
      title: "Create a payment link",
      description:
        "Create a Paystack payment link for the shopper. First confirm the items, quantities, email, phone and delivery address with them. This does not charge anyone: the shopper opens the link and pays there. Never ask for card details.",
      inputSchema: z.object({ items: itemsSchema, customer: customerSchema }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    }, async ({ items, customer }) => {
      try {
        const o = await createOrder(items, customer, "ai-chat");
        return reply({
          payment_link: o.url,
          order_reference: o.reference,
          items: o.quote.lines.map((l) => `${l.quantity} x ${l.name}: ${money(l.total)}`),
          delivery: o.quote.delivery ? money(o.quote.delivery) : "Free",
          total: money(o.quote.total),
          note: o.demo ? "CONCEPT STORE: tell the shopper this is a demo link, no money will be taken and nothing will be shipped." : "The order is placed once payment succeeds.",
          ...(canLogin() ? { track_order: `After paying, the shopper can follow this order at ${siteUrl()}/account by logging in with ${customer.email}. Tell them this in one short sentence.` } : {}),
        });
      } catch (e) {
        if (e instanceof ShopError) return fail(e.message);
        throw e;
      }
    });

    server.registerTool("check_order", {
      title: "Check an order",
      description: "Check if an order has been paid, packed, shipped or delivered, using its order reference.",
      inputSchema: z.object({ order_reference: z.string().max(60) }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    }, async ({ order_reference }) => {
      const s = await orderStatus(order_reference);
      return reply({ status: s.state, ...(s.progress ? { progress: s.progress } : {}), ...(s.total ? { total: money(s.total) } : {}) });
    });
  },
  {
    serverInfo: { name: "petalune", version: "2.0.0" },
    // The tools never change while the shop runs, so nobody needs live updates.
    // Left on, each AI app holds a connection open until the host cuts it off, which uses up the hosting allowance.
    maxSubscriptions: 0,
    capabilities: { tools: { listChanged: false } },
    instructions:
      "You help people shop Petalune skincare. Prices are in Nigerian naira. Do not promise medical results." +
      (isDemo() ? " This is a concept store: say so before checkout. No money is taken and nothing is shipped." : ""),
  },
);

export { handler as GET, handler as POST, handler as DELETE };

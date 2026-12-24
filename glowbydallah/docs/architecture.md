# Architecture

## How it fits together

```
 Shopper on the site ──> /api/checkout ──┐
                                         ├─> lib/checkout ──> Paystack ──> /order (checks payment)
 Shopper in ChatGPT ───> /mcp ───────────┘        │
 or Claude                                   lib/shop (rules)
                                                  │
                                            lib/products (catalogue)
```

Built with Next.js, Tailwind CSS, Motion (animation), Lenis (smooth scroll) and `mcp-handler` (the AI connection).

## Rules the code keeps

- **Prices come from the server.** The browser and the AI send only product ids and quantities.
- **The AI never handles cards.** It returns a link, and the shopper pays on Paystack.
- **A payment counts only after Paystack confirms it.** The `/order` page asks Paystack and does not trust the web address.
- **No key means demo mode.** Demo links say clearly that no money is taken.

## ADR 1: No database yet

**Status:** Accepted, 24 December 2026

**Context:** One small shop with six products, a tight budget and no staff to run servers.

| Option | Good | Bad |
| --- | --- | --- |
| **Products in code, orders in Paystack** (chosen) | Free, very little to break | Changing a price needs a redeploy. No stock counts. |
| Database and admin page | Edit from a phone, track stock | More to build, secure and pay for |
| Shopify | Ready-made admin | Monthly fee, less control of the design |

**Decision:** Keep products in `lib/products.ts` and store order details on the Paystack payment.

**Consequences:** It is cheap and simple, but it can oversell, because it does not know what is in stock.

## When to add more

| When this happens | Add this |
| --- | --- |
| Stock runs out between orders | A database, plus a Paystack webhook that lowers stock |
| Orders need packing lists or WhatsApp alerts | The same webhook, sending a message for each paid order |
| Someone abuses the checkout | Rate limits on `/mcp` and `/api/checkout` |
| Shoppers want order history in chat | Sign-in for the AI connection |

# Architecture

## How it fits together

```
 Shopper on the site ──> /api/checkout ──┐
                                         ├─> lib/checkout ──> Supabase place_order (price, stock)
 Shopper in ChatGPT ───> /mcp ───────────┘         │
 or Claude                                         └──> Paystack payment page
                                                             │
          /order page and /api/paystack/webhook <────────────┘
                     │ ask Paystack "was this paid?"
                     ├──> Supabase confirm_order (marks paid, lowers stock once)
                     └──> Resend emails the admins, once per order

 Owner ──> /admin ──> Supabase, limited by row level security
```

Built with Next.js, Tailwind CSS, Motion (animation), Lenis (smooth scroll) and `mcp-handler` (the AI connection).

## Rules the code keeps

- **Prices and stock come from the database.** The browser and the AI send only product ids and quantities.
- **The database guards itself.** Shoppers can read products, place an order and see the status of an order whose reference they hold. Only admins can read customer details or edit products. Only the server can mark an order paid.
- **The AI never handles cards.** It returns a link, and the shopper pays on Paystack.
- **A payment counts only after Paystack confirms it.** The `/order` page asks Paystack and does not trust the web address.
- **Customers see only their own things.** Profiles are limited by row level security. Past orders come from `my_orders`, which leaves out the shop's notes. It includes guest and AI chat orders with the same confirmed email, without their address.
- **Accounts never block a sale.** Guest checkout always works, and an expired login turns into a guest order.
- **The AI chat connection has no live updates.** Every request is short, because open connections use up the hosting allowance.
- **Login codes are limited** per email, per visitor and per day, in `may_send_code`.
- **Both secret keys or no money.** Without them the shop stays a "Concept store" and says so.
- **A webhook must be signed.** Even then, the server asks Paystack again before trusting it.

## ADR 1: No database yet

**Status:** Replaced by ADR 2

**Context:** One small shop with six products, a tight budget and no staff to run servers.

| Option | Good | Bad |
| --- | --- | --- |
| **Products in code, orders in Paystack** (chosen) | Free, very little to break | Changing a price needs a redeploy. No stock counts. |
| Database and admin page | Edit from a phone, track stock | More to build, secure and pay for |
| Shopify | Ready-made admin | Monthly fee, less control of the design |

**Decision:** Keep products in `lib/products.ts` and store order details on the Paystack payment.

**Consequences:** It is cheap and simple, but it can oversell, because it does not know what is in stock.

## ADR 2: Supabase for products, stock and orders

**Status:** Accepted, 24 December 2026

**Context:** The shop is becoming real. The owner needs to change prices from a phone, stop selling what has run out, and see who to ship to.

**Decision:** Use one free Supabase project. Checkout rules live in database functions, so the website and the AI shop cannot disagree. The admin page talks to Supabase directly, and row level security decides what it may do.

**Consequences:**

- Changes appear on the shop straight away, with no redeploy.
- An unpaid order does not hold stock, so two people can still pay for the last item. The later order is flagged.
- `place_order` and `order_summary` are open to the public on purpose. Supabase's security check warns about them. Orders are limited to 10 unpaid per email each hour, and a summary never includes customer details.
- Free Supabase projects can be paused after a quiet week. A daily request to `/api/health` makes that less likely, but does not guarantee it.

## ADR 3: A concept store with its own repository

**Status:** Accepted, 28 December 2026

**Context:** The shop is now a portfolio piece under a made-up brand, Petalune. It used to be a folder inside another project's repository.

**Decision:** Give it its own repository, and keep the full shop (accounts, stock, AI chat, payments) with payments off.

**Consequences:** Changes here cannot affect other sites. Turning it into a client's real shop means changing the brand, products and photos, then adding the payment keys.

## When to add more

| When this happens | Add this |
| --- | --- |
| Email alerts are missed | A WhatsApp alert, sent from the same place (`lib/alert.ts`) |
| Fake unpaid orders pile up | Limits by visitor address, and a job that clears old unpaid orders |
| Steady sales | A paid Supabase plan, for backups and no pausing |
| Shoppers want their account in AI chat | Sign-in for the AI connection |

# GlowbyDallah

A skincare shop you can use two ways: on the website, or by chatting with ChatGPT or Claude. Both use the same products and prices, and both end in a Paystack payment link.

**It starts in demo mode.** The products, prices, ingredients and delivery fees are made up, and no money moves until you add a Paystack key.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # store rules and checkout
pnpm typecheck
```

## Make it real

1. **Products:** edit `lib/products.ts`. The site, the checkout and the AI shop all update together.
2. **Images:** replace the files in `public/img`. The bottles are 3D renders made for this demo. The portraits are Pexels stock photos.
3. **Payments:** in Vercel, open the project, then Settings, then Environment Variables. Add `PAYSTACK_SECRET_KEY`, starting with a `sk_test_` key, and redeploy.
4. **Google:** remove the `robots` line in `app/layout.tsx` when the real products are in.

Paid orders appear in the Paystack dashboard with the items, phone number and delivery address.

## Connect ChatGPT or Claude

The store link is `https://<your-site>/mcp`, with no sign-in. Add it as a custom connector or app in the chat app's settings.

| Tool | What it does |
| --- | --- |
| `search_products` | Finds products by need, ingredient or budget |
| `get_product` | Full details for one product |
| `recommend_routine` | Suggests a routine, using the same rules as the site's quiz |
| `create_checkout` | Returns a Paystack link. It never charges anyone. |
| `check_order` | Says if an order is paid |

Quick check:

```bash
curl -X POST https://<your-site>/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

See [docs/architecture.md](docs/architecture.md) for how it works and what to add as it grows.

## Photo credits

Portraits from [Pexels](https://www.pexels.com): 8140901, 8140903, 8140906, 8140913 and 10159336.

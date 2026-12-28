# Petalune

A concept skincare store you can shop two ways: on the website, or by chatting with ChatGPT or Claude. Both use the same live products, and both end in a payment link. Products, stock and orders are kept in Supabase and managed at `/admin`.

**It is a demo.** The brand, products and prices are made up. Orders are saved, but no money moves and the site says "Concept store" until both secret keys below are added.

## Run it

```bash
cp .env.example .env.local   # then fill in the two Supabase values
pnpm install
pnpm dev                     # http://localhost:3000
pnpm test                    # shop rules and checkout
pnpm typecheck
```

A new database needs the files in `supabase/migrations`, run in order.

## Keep it smooth

Only animate `transform` and `opacity`. Blurs, masks and shadows are fine on things that stay still, but on anything that moves they make phones lag.

## Log in

Shoppers and admins log in at `/account` and `/admin` with a code sent to their email. It needs `SUPABASE_SECRET_KEY` and the Resend settings below. There is nothing to set up in Supabase.

Only emails on the admin list can use `/admin`. To add someone, run this in the Supabase SQL editor, using lower case. To remove them, delete the row.

```sql
insert into private.admins (email) values ('person@example.com');
```

If email is ever down, an admin can use a password instead: in Supabase, open Authentication, then Users, and add a user with a password and **Auto confirm user** on.

Customer accounts are optional. They save delivery details, keep the bag the same on every device, and show past orders. Guest and AI chat orders appear there too, once the shopper logs in with the email they used. The delivery address is hidden on those, in case the wrong email was typed.

## Take real payments

1. In Vercel, open the project, then Settings, then Environment Variables. Add these two, then redeploy:
   - `PAYSTACK_SECRET_KEY`: from Paystack, Settings, API Keys. Start with the `sk_test_` key.
   - `SUPABASE_SECRET_KEY`: from Supabase, Project Settings, API Keys (starts with `sb_secret_`).
2. In Paystack, set the webhook URL to `https://<your-site>/api/paystack/webhook`. This records an order even if the shopper closes the page after paying.
3. Buy something with a Paystack test card. Check that it shows under **To do** in `/admin` and that the stock went down.
4. Swap in the `sk_live_` key and redeploy.

Never put these two keys in the code or in a chat.

## Switch on email (login codes and order alerts)

1. In Resend, create an API key with **Sending access** only.
2. In Vercel, add it as `RESEND_API_KEY`. Also set `ALERT_FROM`, for example `Petalune <orders@your-domain.com>`. The domain must be verified in Resend. Then redeploy.
3. Open `/admin`, Settings, and press **Send me a test alert**.

Login codes are limited to 60 a day in total, so order alerts always have room in the free Resend plan. Raise the limit in `may_send_code` if you move to a paid plan.

Everyone in `private.admins` gets the alerts. Test orders do not send one. If an email fails, Paystack calls the webhook again later and the alert is retried, so set up the webhook above.

## Run the shop

| Job | Where |
| --- | --- |
| Change prices, stock, words or photos | `/admin`, Products |
| Pack and ship | `/admin`, Orders, **To do**. Never ship from **Not paid** or **Test**. |
| Change delivery prices | `/admin`, Settings |
| Show the shop on Google | `/admin`, Settings. Leave it off while the store is a demo. |

If two people pay for the last item at the same moment, the second order carries a "Not enough stock" note. Contact that customer to refund or swap.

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

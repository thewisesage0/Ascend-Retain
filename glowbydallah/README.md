# GlowbyDallah

A skincare shop you can use two ways: on the website, or by chatting with ChatGPT or Claude. Both use the same live products, and both end in a Paystack payment link. Products, stock and orders are kept in Supabase and managed at `/admin`.

**It starts in test mode.** Orders are saved, but no money moves until both secret keys below are added.

## Run it

```bash
cp .env.example .env.local   # then fill in the two Supabase values
pnpm install
pnpm dev                     # http://localhost:3000
pnpm test                    # shop rules and checkout
pnpm typecheck
```

A new database needs the files in `supabase/migrations`, run in order.

## Set up the admin login

1. In Supabase, open the project, then Authentication, then Users. Choose **Add user**, then **Create new user**.
2. Enter the email and a strong password, and keep **Auto confirm user** on.
3. Only emails on the admin list get in. To add someone, run this in the Supabase SQL editor, using lower case:

```sql
insert into private.admins (email) values ('person@example.com');
```

To remove someone, delete their row from `private.admins`.

## Take real payments

1. In Vercel, open the project, then Settings, then Environment Variables. Add these two, then redeploy:
   - `PAYSTACK_SECRET_KEY`: from Paystack, Settings, API Keys. Start with the `sk_test_` key.
   - `SUPABASE_SECRET_KEY`: from Supabase, Project Settings, API Keys (starts with `sb_secret_`).
2. In Paystack, set the webhook URL to `https://<your-site>/api/paystack/webhook`. This records an order even if the shopper closes the page after paying.
3. Buy something with a Paystack test card. Check that it shows under **To do** in `/admin` and that the stock went down.
4. Swap in the `sk_live_` key and redeploy.

Never put these two keys in the code or in a chat.

## Get an email for each paid order

1. In Resend, create an API key with **Sending access** only.
2. In Vercel, add it as `RESEND_API_KEY`. Also set `ALERT_FROM`, for example `GlowbyDallah <orders@your-domain.com>`. The domain must be verified in Resend. Then redeploy.
3. Open `/admin`, Settings, and press **Send me a test alert**.

Everyone in `private.admins` gets the alerts. Test orders do not send one. If an email fails, Paystack calls the webhook again later and the alert is retried, so set up the webhook above.

## Run the shop

| Job | Where |
| --- | --- |
| Change prices, stock, words or photos | `/admin`, Products |
| Pack and ship | `/admin`, Orders, **To do**. Never ship from **Not paid** or **Test**. |
| Change delivery prices | `/admin`, Settings |
| Show the shop on Google | `/admin`, Settings, once the real products are in |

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

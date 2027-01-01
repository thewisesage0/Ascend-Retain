# Aira's Realm: setup guide

Do these in order. Nothing here needs code. Each step says what to click.

## 1. Database (Supabase)
1. Create a free project at supabase.com.
2. Open **SQL Editor**. Paste and run `supabase/migrations/20260101000000_init.sql`, then `20260102000000_adsense_slot.sql`.
3. Optional: run `supabase/seed.sql` to add the four books that have covers (as drafts).
4. **Authentication → Providers → Email**: keep **Confirm email ON**.
5. **Authentication → URL Configuration**: set the Site URL to your real web address and add `https://YOUR-SITE/auth/callback` as a redirect URL.
6. **Make yourself the author.** Run this once in the SQL Editor, with your own email, *before* you sign up on the site:
   `insert into private.author_allowlist (email) values ('you@example.com');`
   Then sign up on the site with that email. Your account becomes the author and the **Writing Desk** appears at `/desk`.

## 2. Hosting (Vercel)
1. Import the repository. Set **Root Directory** to `airas-realm`.
2. Add the variables from `.env.example` under **Settings → Environment Variables**.
3. Deploy. Then set `NEXT_PUBLIC_SITE_URL` to the final address and redeploy.

## 3. Payments (Paystack)
1. Create a business account at paystack.com (ID and bank details are needed; approval takes days).
2. Copy the **test** secret key into `PAYSTACK_SECRET_KEY`. Try a test purchase.
3. In Paystack **Settings → API Keys & Webhooks**, set the webhook URL to `https://YOUR-SITE/api/paystack/webhook`.
4. Swap in the **live** key when you are ready.

## 4. Email (Resend)
Create an account, verify your domain, add `RESEND_API_KEY` and set `EMAIL_FROM`. This powers the newsletter, receipts and contact messages.

## 5. "Ask the Realm" guide (optional)
Add `ANTHROPIC_API_KEY`. The guide only answers from your own books and only from chapters the reader has opened. The default model is `claude-opus-5-6`; override with `ANTHROPIC_MODEL`. It needs 30-day data retention, and the server-side refusal fallback is on.

## 6. Google AdSense (later)
Apply once the site has real traffic, a privacy policy and plenty of free public pages. Then paste your publisher id and ad unit id in **Desk → Settings**. Ads only show on free public pages, never in the reader or paid books. Romance covers can limit which ads Google allows.

## 7. Before you go live
- The Privacy and Terms pages are **drafts**. Have a lawyer read them.
- Downloads are not watermarked. They use 60-second links, a daily limit and a download log, but a buyer can still share a file.
- Add your books, characters, maps and prices in the Writing Desk, then set books to **Published**.

## Run it on your computer
```
npm install
cp .env.example .env.local
npm run dev
```
With no Supabase variables set, the site shows sample content in preview mode.

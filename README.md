# Ascend Retain

A single-page, browser-only demo of an AI-assisted subscriber retention workflow.

## Run locally

Open `index.html` in a browser. There is no build step or package install. The demo works without a backend; only the "Book a call" form needs the deployed site.

## Demo interactions

- Filter and search 12 fictional customer records.
- Open a customer to inspect the risk score, behavior signals, and usage timeline.
- Edit or regenerate a suggested win-back message in Friendly, Concise, and Offer-based tones.
- Queue a message to see a demo-only confirmation.
- Submit "Book a call" to email a real request to the site owner.

## Data and safety

All customer records and metrics are fictional sample data, labelled **Demo data** in the interface. No customer messages are sent. The one exception is the "Book a call" form, which sends the visitor's email address to `api/book.js`, and that emails it to the site owner through Resend.

## Deployment

Deploy on Vercel from the repository root, without a build command. Set `RESEND_API_KEY` (sending access) and `BOOKING_TO_EMAIL` in the project's environment variables.

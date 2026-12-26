# MonShop — Next.js demo

Next.js version of the PHP demo shop in `../htdocs`. The PHP source is left unchanged.

## Run locally

The local `.env.local` has already been populated from the PHP app's configuration and is ignored by Git. For a fresh copy of this project:

1. Copy `.env.example` to `.env.local`.
2. Set `SWITCHBOARD_API_KEY` in `.env.local`.
3. Run:

```powershell
npm run dev
```

Open `http://localhost:3000`.

The API key is read only by the server-side `/api/evaluate` route. Do not rename it to a `NEXT_PUBLIC_*` variable or put a production key in a browser app. Allow your deployment's server to reach the Switchboard API; browser CORS does not apply to this server-to-server request.

## What it demonstrates

- `order-rules` checks the submitted name, country, and city before admitting a visitor.
- `shop-home` controls the home page; `promo-banner` controls the promotion.
- `shop-checkout` controls access to checkout.
- Cart and visitor data are kept in the current browser session only. The checkout is simulated and does not process or store payment details.

The promotional flag is evaluated in the background so it does not delay the product page. During entry, the visitor rule and home-page flag are evaluated in parallel. A slow or sleeping Switchboard backend can still delay a required access decision; the app shows a loading state while that request is in progress.

The API route allows up to 60 seconds for Switchboard evaluation. Its Vercel function duration is explicitly set to 60 seconds; configure `SWITCHBOARD_TIMEOUT_MS` no higher than this limit.

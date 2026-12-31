# Atlas Wealth OS

**Private, mobile-first personal wealth workspace.** Track investments, transactions, cash, bank accounts and other assets in one responsive dashboard.

## Included
- Portfolio overview: net assets, investment value, unrealised gain/loss and allocation.
- Holdings, transaction history, cash and other asset categories.
- Responsive mobile layout and installable PWA manifest.
- Supabase Auth integration and Postgres data access.
- Row-level security policies that scope each record to its owning user.
- CSV export of holdings.
- Optional BharatStock end-of-day market-price refresh for Indian equity holdings.
- Unit tests for portfolio calculations and GitHub Actions CI.

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add Supabase project URL and anon/publishable key, or leave blank for read-only preview mode.
5. Run `npm run dev`.

## Configure Supabase
1. Create a Supabase project and enable email authentication.
2. Run the SQL files in `supabase/migrations/` in timestamp order in the Supabase SQL editor.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`.
4. Sign up and confirm the account according to your Supabase email settings.

Never put a service-role key in a browser app. Never commit `.env.local`, account numbers, statements, or real financial data. RLS is required even when the frontend filters by user ID.

## BharatStock market prices (optional)
This branch adds a manual end-of-day price refresh for the user's own Indian equity holdings.

1. Create a BharatStock account at [bharatstockapi.com](https://bharatstockapi.com/) and create an API key. The provider says its Free plan includes **40 requests per UTC day**, batch quotes for up to **50 symbols per request**, and the most recent **one year** of historical time-series data. It is EOD data, not a live streaming feed. Check the provider's [pricing](https://bharatstockapi.com/pricing) before relying on a quota, because plans can change.
2. In the Supabase project, deploy the Edge Function:
   `supabase functions deploy refresh-market-prices`
3. Add the provider key as a Supabase Edge Function secret (never as a Vite variable):
   `supabase secrets set BHARATSTOCK_API_KEY=your_key_here`
4. Deploy the latest SQL migration in `supabase/migrations/`.
5. Sign in to Atlas, open **Investments**, and choose **Refresh prices**. The function reads only the signed-in user's holdings, calls BharatStock's batch quote endpoint, and updates prices for symbols with a valid, non-stale quote.

The provider key stays server-side in Supabase. The browser never calls BharatStock directly. The free quota is shared by the API key, so repeated manual refreshes can use it up. The refresh is manual in this initial implementation; it does not yet run on a schedule. The provider's terms permit internal use in your own app but prohibit reselling or redistributing its raw data. Do not use this integration for a public market-data feed without obtaining the required rights.

## Checks
- `npm run lint`
- `npm run test`
- `npm run build`

## Important limitations
- BharatStock supplies end-of-day prices, not guaranteed intraday/live streaming quotes.
- Unsupported symbols and stale provider quotes are skipped; the last stored price is retained.
- Preview data is illustrative, read-only and is not uploaded.
- This is a personal record-keeping tool, not a bank, broker, tax adviser or investment adviser.
- Review calculations, database policies and workflow before using real records.
- CI currently uses `npm install`; after approving the initial build, generate and commit a lockfile with `npm install` locally for reproducible installs.

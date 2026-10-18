# Atlas Wealth OS

**Private, mobile-first personal wealth workspace.** Track investments, transactions, cash, bank accounts and other assets in one responsive dashboard.

## Included
- Portfolio overview: net assets, investment value, unrealised gain/loss and allocation.
- Holdings, transaction history, cash and other asset categories.
- Responsive mobile layout and installable PWA manifest.
- Supabase Auth integration and Postgres data access.
- Row-level security policies that scope each record to its owning user.
- CSV export of holdings.
- Unit tests for portfolio calculations and GitHub Actions CI.

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add Supabase project URL and anon/publishable key, or leave blank for read-only preview mode.
5. Run `npm run dev`.

## Configure Supabase
1. Create a Supabase project and enable email authentication.
2. Run `supabase/migrations/202610180001_initial_schema.sql` in the Supabase SQL editor.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`.
4. Sign up and confirm the account according to your Supabase email settings.

Never put a service-role key in a browser app. Never commit `.env.local`, account numbers, statements, or real financial data. RLS is required even when the frontend filters by user ID.

## Checks
- `npm run lint`
- `npm run test`
- `npm run build`

## Important limitations
- Prices are manually entered, not live market quotes.
- Preview data is illustrative, read-only and is not uploaded.
- This is a personal record-keeping tool, not a bank, broker, tax adviser or investment adviser.
- Review calculations, database policies and workflow before using real records.
- CI currently uses `npm install`; after approving the initial build, generate and commit a lockfile with `npm install` locally for reproducible installs.

## Review
This implementation is on `feature/atlas-wealth-os` for owner review. Please inspect the pull request before merging into `main`.

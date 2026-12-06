# Configuration and Supabase

The published source intentionally does not ship the author's live backend configuration.

1. Copy `.env.example` to `.env` at the repository root.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for your Supabase project.
3. Review and run the SQL files in order: `supabase/schema.sql`, `supabase/fix-storage.sql`, `supabase/app-update.sql`.
4. Change the seeded admin email in the schema and `ADMIN_EMAILS` in `src/lib/account.jsx` for your deployment. Server-side row-level security, not frontend email checks, must enforce authorization.
5. Enable your required auth providers. Configure Google OAuth and allow `paperkit://auth-callback` plus the exact web origin/path in Supabase Auth Redirect URLs.
6. Review every table/storage RLS policy and test with regular and admin accounts. Do not deploy on the assumption that frontend checks alone are sufficient.

Only the **public publishable key** belongs in the frontend. Never use a `service_role`/secret key, database password or GitHub token here. Vite bundles `VITE_*` values into public JavaScript.

The historical [SUPABASE-SETUP.md](../SUPABASE-SETUP.md) explains the original integration; `.env` is now the source of the frontend URL/key. Desktop mode bypasses account features for local tools.

Update feed and developer links live in `src/lib/developer.js`. Promo metadata lives in `promo/gen/layout.py`. Keep release URLs, versions, sizes and hashes synchronized.

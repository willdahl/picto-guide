# Supabase integration status

Checked 2026-12-10. Live integration remains blocked on project access/selection.

## Verified locally

- Read the existing migration, seed, adapter and setup instructions. The app uses supabase-js HTTPS APIs, not a direct PostgreSQL connection.
- `node --import tsx --test src/lib/data/*.test.ts`: 5/5 pass, including captured official SEPTA evidence consistency and IndexedDB lifecycle/ownership. These tests do not verify deployed Supabase policies.
- No populated Supabase URL, publishable/legacy anon key, management token or DATABASE_URL found in the checked local environment. Only presence was reported; no credentials printed and `.env.local` was not modified.
- Supabase CLI, psql and Docker were not found on PATH. A Supabase connector is available in the plugin directory but is not installed. No configured project has been selected.
- No Transitland requests made, no shared UI/package changes, no dev-server restart.

## Local development and Vercel handoff

Both environments use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Local values belong in ignored `.env.local`, preserving unrelated entries. Vercel values belong in project environment settings for the intended deployment environments. Restart local dev only with the preview coordinator; rebuild/redeploy Vercel after setting public variables.

The current API client requires no downloaded database SSL certificate. HTTPS handles transport for Auth, database API and Storage. A database root certificate instead applies to direct PostgreSQL tooling or a Dreambase database connection, together with its host/user/password and TLS verification configuration. The user's certificate source and Dreambase connection details remain unconfirmed.

Using the same Supabase project locally and on Vercel shares database records and photo objects. Anonymous browser sessions remain separate across origins; a local contributor does not automatically own the same photos from the hosted app. Database password/service-role/secret keys must never use NEXT_PUBLIC names.

## Not yet verified against a project

- Migration and verified SEPTA seed applied.
- Private stop-photos bucket, ownership policies and grants deployed.
- Anonymous Auth enabled.
- Live upload/list/edit/remove, signed URLs and two-contributor authorization.
- Dreambase connection and photo_coverage query.

Next required input: connect the Supabase plugin and identify the intended existing project, or provide its dashboard link and an authorized access path. The SSL certificate alone supplies neither project API credentials nor database authentication. Do not create paid resources without authorization.

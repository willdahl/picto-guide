# Vercel deployment

PictoGuide targets Vercel's Next.js runtime. The checked-in `vercel.json` selects Next.js and the existing build script. Deploy the repository root; do not use static export, because directions use server-side API routes.

## Project setup

1. Import `willdahl/picto-guide` from GitHub into the intended Vercel account/team.
2. Use the repository root, Next.js framework, `npm ci` installation, and `npm run build`. Keep the framework's output-directory default.
3. A deployment without service credentials runs in browser-local demo mode.
4. Configure service environment variables for the desired Vercel environments, then redeploy.

| Variable | Exposure | Purpose |
| --- | --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Browser-visible | Shared stop/photo database |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Browser-visible, protected by RLS | Supabase client access |
| GOOGLE_MAPS_API_KEY | Server-only | Existing live Google transit directions |
| TRANSITLAND_API_KEY | Server-only | Transitland adapter under development; do not enable live use until quota controls are ready |

Do not upload `.env.local` or paste secrets into GitHub. Configure credentials through Vercel environment settings. Public Supabase variables must be set before build. Provider keys must never use a `NEXT_PUBLIC_` prefix.

## Limited Transitland quota

Keep demo mode the default. The dedicated Transitland workstream is verifying product capabilities and building fixture-tested code without authenticated calls. Any production quota cap must persist across Vercel functions and deployments; process-local counters are not a global budget. Do not enable polling, prefetches, automatic retries, or health checks that consume provider calls. Consult `docs/TRANSITLAND.md` when that workstream delivers its findings.

## Release checks

- Run the Supabase migration/seed and anonymous-auth setup in `supabase/README.md` before enabling shared contributions.
- Confirm photo upload, refresh, attribution, edit/remove, and two-user ownership enforcement on the deployment.
- Test a live routing provider only with an explicitly allocated call budget.
- Browser-local demo photos do not migrate from localhost to the Vercel origin.

Preparation does not create a Vercel project or deploy the site. Account/team access is still required.

References: https://vercel.com/docs/frameworks/full-stack/nextjs and https://vercel.com/docs/environment-variables

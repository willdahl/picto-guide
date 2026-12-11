# Vercel deployment status

Updated: 2026-12-10 (America/Chicago).

## Current outcome

Deployment is pending Vercel sign-in. No Vercel project, deployment URL, or account/team connection has been established by this deployment chat. No hosted route verification has occurred.

## Confirmed preparation

- Read `AGENTS.md`, `README.md`, `docs/VERCEL.md`, and the installed Next.js deployment guides.
- `vercel.json` selects Next.js and `npm run build`; use repository root and the framework output default.
- Inspected repository HEAD `d04024a`; other workstreams have uncommitted Transitland files. No shared app/package files were changed.
- The coordinator reported a passing production build before handoff; this chat has not rerun it or disrupted the localhost preview.
- Existing UI explicitly labels browser-local photo storage and hand-authored demo journeys.
- No local Vercel CLI executable was found, no CLI auth token was present in the standard macOS auth file, and no `VERCEL_TOKEN` environment variable was set. An `npx vercel@latest whoami` attempt did not produce a result during inspection.
- The Vercel connector is available in the directory but is not installed. The in-app browser dashboard redirected to Vercel's login page.

## Required next step

The user must sign in to Vercel. Then import `https://github.com/willdahl/picto-guide`, confirm the intended pushed commit and free/default account scope, leave all service credentials and live provider flags unset for the initial demo, and deploy. Do not upload `.env.local` or the shared uncommitted checkout.

## Remaining verification

Record the successful deployment URL and commit, then verify home, stops, linked stop detail, journey, and about routes. Verify demo labels and browser-local photo upload/refresh with a non-sensitive sample. Do not spend authenticated Transitland calls or invoke live-provider health checks.

## Environment changes

None made. Supabase configuration remains owned by the separate backend workstream. Provider keys remain server-only and live flags must stay disabled until explicitly cleared by the provider workstream and quota policy.

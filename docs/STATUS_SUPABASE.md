# Supabase integration status

Verified live on 2026-12-10 against the configured PictoGuide project.

## Completed

- Applied `supabase/migrations/202612100001_pictoguide.sql` and `supabase/seed.sql` in one transaction after confirming the public schema had no tables.
- Created the database tables, security-invoker views, row-level policies, and private `stop-photos` bucket with file limits.
- Enabled anonymous contributor sign-in through the Management API.
- Verified all four seeded stops are readable using the public app key.
- Created two temporary contributor identities and verified photo upload, public metadata, uploader identity/time, signed image download, owner editing and removal.
- Verified the second contributor cannot edit the first contributor’s photo, delete their stored file, or insert a photo under their storage path.
- Removed the temporary verification image, metadata, profiles and Auth users after testing.

The Management API token is stored only in ignored `.env.local`, with owner-only file permissions. It is not needed by the browser or deployed app. No Transitland calls were made.

## Deployment requirements

The app uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Local configuration is present. Vercel must use the same values and be rebuilt after public environment changes; Vercel deployment verification remains separate.

Anonymous identities are browser-specific. The local and hosted app share data when pointed at this project, but do not automatically share contributor ownership sessions.

## Remaining verification

Dreambase connection and hosted Vercel end-to-end UI verification are separate from the completed live Supabase API checks.

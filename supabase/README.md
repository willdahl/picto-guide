# PictoGuide database setup

1. Create a Supabase project. Run `migrations/202612100001_pictoguide.sql` in its SQL editor, then run `seed.sql`. Alternatively link the Supabase CLI project and use `supabase db push`, then execute the seed explicitly. The migration requires Supabase's Auth/Storage schemas and PostgreSQL 15+ security-invoker views.
2. Enable **Authentication → Providers → Anonymous sign-ins**. Configure abuse controls/CAPTCHA for a public deployment; the MVP name form uses anonymous authenticated identities. Names are public display labels, never credentials.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported). Restart/rebuild Next.js after changing public env vars. Never put a service-role key in these variables.
4. Open `/stops`, enter a contributor name, upload an image, refresh, edit, and remove. Repeat from a second browser profile: public photos should be visible, but editing/removing another identity's photos must fail. Flagging hides a photo for moderation. Use an administrative SQL session to inspect/resolve flags; there is no moderation UI yet.
5. Query `select * from public.photo_coverage order by route_id, name;` for active real-photo counts and latest upload timestamps. These are upload times, not verification dates. Placeholder and flagged/removed photos are excluded.

No env vars means an immediately available browser-local demo. Its IndexedDB blobs and contributor identity persist on the same origin/browser. Limit: 5 MiB per JPEG/PNG/WebP, 50 MiB total. Browser quota/private-mode restrictions can impose a lower limit; failures are surfaced. Clearing site data removes demo content. Demo identity/ownership is functional UI isolation, not security against someone with browser developer tools.

Live files are in the private `stop-photos` bucket. Signed read URLs expire in one hour; reload/list again to refresh them. Already-issued URLs may remain usable until expiry after removal/flagging. Ownership is enforced by RLS plus column grants; uploader and upload time use database defaults and cannot be supplied through the authenticated insert grant. Owners can edit metadata/remove, not restore moderated records. The definer flag function only flags an active photo for a signed-in identity. Storage overwrites are disabled; only the owner can delete. Failed metadata insertion attempts file cleanup; a network interruption can still leave an orphan file requiring administrative cleanup.

Client validation checks image MIME, signature, size and metadata. Storage independently limits MIME and size. It does not decode/re-encode image content; production media scanning, EXIF stripping and abuse moderation are separate hardening work. No real photo assets are committed.

## Stop provenance and scope

Checked **2026-12-10** using official sources:

- Route membership, names, IDs and coordinates: https://www3.septa.org/api/Stops/index.php?req1=94
- Direction and headsign: https://www3.septa.org/api/BusSchedules/index.php?req1=27136&req2=94 (also 1630, 21222, 27016)
- Published route/timing points: https://schedules.septa.org/current/94.pdf

Raw responses are preserved in `evidence/`. Southbound seed: **27136** Bethlehem Pk & Station Av → **1630** Bethlehem Pk & Springfield Av → **21222** Chestnut Hill Loop. The observed trip 842117 called those points in that order at 20:11, 20:16, 20:22. Direction ID 1 was Chestnut Hill. Opposite-side Fort Washington **27016** had direction ID 0, Montgomery Mall (with some short-turn headsigns).

This is a curated set of timing points, not the full Route 94 stop inventory. `sequence` is relative curated order, not a fabricated GTFS sequence. Stop 21222 also serves departures toward Montgomery Mall; this initial `Stop` contract exposes one route/headsign per stop, so only the Chestnut Hill arrival association is seeded. Do not infer northbound journey coverage from it. The normalized `route_stops` table supports additional direction/pattern associations later, but callers must then handle multiple associations for the same canonical stop ID. Current verification is feed verification, not an on-site audit or a guarantee about detours.

## Checks

`node --import tsx --test src/lib/data/repository.test.ts`

Run `npm test` for the complete data and routing suite. The persistence test uses the included test-only `fake-indexeddb` dependency. It is not imported by the app. Coordinator also verified upload and refresh persistence in a real browser. Run the two-session live RLS checks above before production; local tests cannot validate a remote project's policy deployment.

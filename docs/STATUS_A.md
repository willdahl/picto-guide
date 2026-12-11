# Session A — complete implementation, live deployment pending credentials

Implemented only `src/lib/data/**`, `src/lib/supabase/**`, `supabase/**`, and this file. No shared contracts/config/dependencies changed; no commits or branch changes.

- `getRepository(): StopRepository` exported from `src/lib/data/repository.ts`; safe to import in client components, browser persistence opens only during operations. Picks Supabase only when both public URL/key exist. Configured errors are surfaced rather than silently falling back to demo.
- `DEMO_STOPS: Stop[]` exported from `src/lib/data/stops.ts`. Four official records: 27136 Fort Washington toward Chestnut Hill, 1630 Springfield toward Chestnut Hill, 21222 Chestnut Hill Loop arrival, 27016 Fort Washington opposite direction. Stable internal UUIDs. Official feed evidence checked 2026-12-10 is saved in `supabase/evidence/`. Route schedule: https://schedules.septa.org/current/94.pdf; stop feed: https://www3.septa.org/api/Stops/index.php?req1=94; directional feed: https://www3.septa.org/api/BusSchedules/index.php?req1=27136&req2=94 (and other IDs).
- Demo sign-in, search, upload, list, edit, remove, flag work against persistent IndexedDB. Blobs are stored, object URLs regenerated on reads after page load. 5 MiB image limit, 50 MiB demo total, atomic quota check, useful errors. Removal reclaims stored blob space. Name changes retain identity; identity is browser-local.
- Supabase anonymous-auth sign-in, profile upsert, repository operations, private Storage uploads/signed read URLs, cleanup attempts after failed inserts. Uses coordinator's `@supabase/supabase-js`; no additional runtime dependency.
- Migration creates normalized canonical stops/route associations, profiles, photos, flags; RLS ownership, restricted column grants, trusted uploader/time defaults, owner-only Storage deletion, no overwrites, authenticated flag RPC, security-invoker public views and real-photo coverage. No public emails.
- `supabase/README.md` has migration/seed/Auth/env instructions, evidence/provenance, policy checks, coverage query, limits. `supabase/seed.sql` mirrors demo records.

## Verification

- `node_modules/.bin/tsc --noEmit`: PASS at completion.
- `node --import tsx --test src/lib/data/repository.test.ts`: 4/4 PASS (official evidence consistency, directional search, image/size rejection, metadata validation).
- `PICTOGUIDE_IDB_TEST_ADAPTER=/tmp/picto-data-test/node_modules/fake-indexeddb/auto/index.mjs node --import tsx --test src/lib/data/*.test.ts`: 5/5 PASS. Lifecycle test verifies persisted Blob+caption, edit, another identity's edit/remove denial, flag hiding, and removal freeing Blob bytes. Adapter installed only in `/tmp`; optional test skips without it. No project dependency edits required.
- Initial `tsx` CLI invocation hit sandbox IPC permission error; `node --import tsx` runs tests successfully without escalation.

## Remaining limits / coordinator notes

- No Supabase credentials or local SQL runtime: migrations/RLS/Storage were reviewed but NOT executed against a real project. Run documented two-session auth/policy checks before live deployment. Real-browser refresh QA remains an integration check; persistence here was exercised with IndexedDB's Node test adapter.
- Anonymous auth must be enabled in Supabase. Without it, sign-in explains the requirement. Signed URLs expire after one hour; re-list/reload refreshes. Existing signed links can outlive a moderation/removal event until expiry.
- Seed is three southbound timing points plus one opposite-direction point, NOT a complete stop inventory. Direction IDs are verified via official API, not inferred from coordinates. Northbound loop association is not represented by the single-headsign shared Stop contract; do not claim full reverse-direction coverage.
- No user-supplied real photos, no placeholder photos counted as coverage. Demo is intentionally browser-local and not an authorization boundary against developer-tools manipulation.
- Production hardening remaining: anonymous-auth abuse controls, media decoding/scanning/EXIF stripping, moderation UI, orphan upload cleanup. MIME+signature checks run in client; Storage enforces MIME+size independently.
- Existing root `npm test` only runs routing tests. Coordinator can include `src/lib/data/*.test.ts` in the test script; use `node --import tsx --test` if sandbox IPC blocks the tsx wrapper.

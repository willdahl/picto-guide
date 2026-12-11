# Transitland integration handoff

Status: the adapter passed one authorized local live routing test. The deployed/private HTTP endpoint remains disabled by default. **Authenticated Transitland calls spent: 1; retries: 0.** Routing access was confirmed by HTTP 200; account plan and remaining allowance are still unknown. Automated test fixtures remain synthetic. The existing Google and demo paths are unchanged.

## Capability findings (2026-12-10)

Transitland has two relevant services. The [REST API](https://www.transit.land/documentation/rest-api) provides route/stop/schedule lookup. Its route records describe transit lines; they are not origin-to-destination itineraries. Separately, the [Interline Routing Platform](https://www.transit.land/documentation/routing-platform) documents journey planning using the same API-key mechanism. Public documentation establishes product capability, **not this particular key's entitlement or remaining quota**.

The [transit endpoint](https://www.transit.land/documentation/routing-platform/transit-otp) is `GET https://transit.land/api/v2/routing/otp/plan`. It returns walking/transit itineraries. Documentation lists US static-schedule coverage and Bay Area realtime coverage; Philadelphia service must be treated as schedule-based. Walking instructions lack street-by-street maneuvers. The adapter disables fallback service dates and requests one itinerary. It does not treat Transitland as a drop-in Google response format.

[Billing documentation](https://www.transit.land/documentation/plans-and-billing) separates REST and routing quotas. A transit planning request counts as one routing request and two metered routing units. The allowance for this account is unknown; no published plan allowance has been assumed. This implementation uses a manually allocated attempt budget, not an estimate of the provider's remaining quota. Display Transitland attribution linked to its terms when using results.

## Implemented boundary

- `app/api/transitland/route.ts`: Node server-only entry, POST only, environment loaded at request time.
- `src/lib/transitland/provider.ts`: validates the two existing curated places, UTC departure within seven days, and per-request `confirmLiveCall: true`; converts to America/New_York; sends a single request to the fixed provider URL using the `apikey` header.
- `normalize.ts`: locally typed `TransitlandJourney`, with attribution and conservative unmatched boarding/alighting locations. No canonical photo association is inferred from a numeric stop ID, name, or proximity. Unusable results return an error rather than silently replacing them with a demo.
- `endpoint.ts`: requires a separate operator bearer token; bounds JSON body size; returns fixed sanitized errors and no-store responses.
- `quota.ts` / `quota.sql`: atomically reserve attempts in a shared Supabase Postgres row before contacting Transitland. A missing, expired, exhausted, disabled, malformed, or unreachable ledger fails closed. Reservations are never refunded, including timeouts and uncertain outcomes.
- `fixtures.ts` / `transitland.test.ts`: synthetic responses and injected transports. Tests never load `.env.local` or use real network fetches.

No polling, startup fetch, page-load fetch, auto-pagination, retries, redirect following, background refresh, or provider health check exists. There is no in-memory quota counter. A deliberate repeated POST is a new attempt. A durable budget of one bounds the whole pilot to one attempted provider request, including simultaneous invocations.

## Configuration required for live pilot

All variables are **server-only**, without a `NEXT_PUBLIC_` prefix. Configure the selected Vercel environment and redeploy; setting a key alone never enables calls.

| Variable | Requirement |
| --- | --- |
| `TRANSITLAND_LIVE_ENABLED` | Exact string `true`; absent/anything else disables live requests. Leave unset initially. |
| `TRANSITLAND_API_KEY` | Existing secret key, supplied privately. Never in query strings or logs. |
| `TRANSITLAND_OPERATOR_TOKEN` | Separate random secret, at least 32 characters. For a trusted operator/server caller only; never ship it to browser code. |
| `TRANSITLAND_QUOTA_SUPABASE_URL` | HTTPS origin of the shared Supabase project. |
| `TRANSITLAND_QUOTA_SERVICE_ROLE_KEY` | Server-only service-role credential for the budget RPC; never the public browser key. |
| `TRANSITLAND_BUDGET_ID` | Explicit durable budget row ID, identical across deployments sharing this allocated allowance. |

Apply `src/lib/transitland/quota.sql` manually to the chosen Supabase database. It creates no allowance. Provision a single budget row only after choosing the permitted number of attempts and expiry, for example:

```sql
insert into public.transitland_budgets
  (id, max_attempts, enabled, expires_at)
values ('picto-transitland-pilot', 1, true, now() + interval '1 hour');
```

The conditional UPDATE locks the matching row and increments only while below the stored cap. All Vercel instances and previews using this key allocation must use that same database and row; creating a fresh row per deployment defeats the shared cap. There is no automatic reset or monthly refill. Do not decrement attempts after an ambiguous failure. External users of the key are outside this app's ledger; confirm their usage separately. The cap bounds this adapter's attempts, not account-wide billing or provider-side processing.

The SQL has not been executed against a database in this task. Before enabling: in a disposable budget row with `max_attempts=1`, invoke the RPC concurrently from two separate DB connections and confirm exactly one `true`, one `false`, and persisted `attempts=1`. Verify missing/disabled/expired budgets return false and anonymous/authenticated roles cannot invoke the RPC or access the table. This costs **zero Transitland calls**. Do not use the pilot row for this test; successful test reservations consume its allowance.

`src/lib/transitland/quota.verify.sql` provides a transactional lifecycle/privilege check for the SQL Editor after installing the schema. It rolls back all test state, checks missing/disabled/expired/exhausted budgets, and checks role grants. It does not replace the separate-session concurrency check.

Continuation check: the local Transitland key and a public Supabase URL are present, but the quota service-role credential, budget configuration, and database management access are unavailable. The Supabase connector is not installed. Live enablement remains unset. The user requested continuation of the one-request test; the later isolated local test below completed without a database. Deployment enablement still awaits durable budget setup.

## Completed local live smoke test

Executed December 10, 2026 at 7:15 p.m. America/Chicago (2026-12-11T01:15:56Z), following the user's explicit request to proceed with one local request. Used the saved key only in the `apikey` header, with redirects disabled, a 20-second timeout, and no retries. No secrets or deployment flags were changed.

- Endpoint: `GET https://transit.land/api/v2/routing/otp/plan`.
- Departure requested: December 11, 2026, 08:30 America/New_York.
- HTTP status: **200**. Response successfully normalized by the existing adapter.
- Result: **12-minute** itinerary from Fort Washington Station coordinates to Chestnut Hill Loop coordinates, including short walking legs and **Route 94 toward Chestnut Hill**.
- Boarding: Bethlehem Pk & Station Av, 40.136498 / -75.213278.
- Alighting: Bethlehem Pk & Summit St, 40.077965 / -75.208156, followed by a walk to the destination. This is not the seeded Chestnut Hill Loop stop; photo associations remain unmatched.
- Exactly **one authenticated request** was sent. Documentation describes two routing units per transit request; actual account metering was not inspected.

This was an isolated local script, not the deployed endpoint. A create-exclusive local receipt prevented accidental rerunning of this particular test; it is **not a global quota cap**. The production endpoint retains its durable-ledger requirement and remains disabled. Supabase was not used for the local test. Raw provider responses and credentials were not persisted. The sanitized receipt is in the machine's temporary directory.

## Deployment smoke-test procedure (not executed)

First inspect the Interline account's plan and usage manually to verify routing access and allowance. Then configure the one-attempt budget above and the private server variables. Do not enable this endpoint publicly through a client-held operator token.

Make exactly **one** authorized `POST /api/transitland` with `Content-Type: application/json`, `Authorization: Bearer <operator-token>` (the separate operator token), and this body, replacing the timestamp with a future instant within seven days:

```json
{
  "originId": "fort-washington",
  "destinationId": "chestnut-hill",
  "departureTime": "2026-12-11T13:30:00Z",
  "confirmLiveCall": true
}
```

For that sample timestamp the sole provider call is:

```text
GET https://transit.land/api/v2/routing/otp/plan
fromPlace=40.136498,-75.213278
toPlace=40.077715,-75.208298
date=2026-12-11
time=08:30:00
maxItineraries=1
useFallbackDates=false
ignoreRealtimeUpdates=true
includeWalkingItinerary=false
fallbackWalkingItinerary=false
allowWalkingItinerary=false
```

Parameters are URL-encoded; the API key is sent only in the `apikey` header. Expected budget: **at most 1 authenticated Transitland request, 2 routing units**, plus one Supabase reservation RPC. No REST lookup, retries, or follow-up calls. A rejection or timeout is still charged against the local attempt budget. Record only HTTP status, sanitized result, and durable attempts count. Never record request headers, key material, or raw provider error bodies. Disable the DB budget and unset `TRANSITLAND_LIVE_ENABLED` afterward; the DB switch also stops old Vercel deployments without waiting for redeploy.

## Decisions for the coordinator

1. Routing access and normalization are now live-verified once. Confirm remaining account allowance before allocating further requests; the deployed endpoint remains unverified and disabled.
2. Adopt the SQL in the database migration workflow after database permission and concurrency checks. Decide a shared budget and expiry. No new package dependency is needed.
3. Add `src/lib/transitland/*.test.ts` to the package test script; this task deliberately did not edit package/lockfiles. Add server-variable placeholders to `.env.example` and setup notes to README if desired.
4. If exposing journeys in the app, extend shared `Journey.source` / `DirectionsRequest.mode` with `'transitland'`, add attribution support, and choose a signed-in server authorization policy. The present operator endpoint is intentionally not a browser integration. Retain separate Google/demo choices and require an explicit user action for a live request.
5. Establish feed-scoped agency/route/directional stop mappings from verified evidence before attaching existing photos. Do not infer that a returned itinerary uses Route 94. Review Transitland/source-feed attribution terms before rendering results.

No shared contracts or UI files were changed. No deployment, budget provisioning, secret edits, commits, or branch changes were performed.

## Local verification

```sh
node --import tsx --test src/lib/transitland/*.test.ts
npm run typecheck
npm test
npm run build
```

Eight fixture tests passed: gates and zero spending, input rejection, successful one-attempt flow, fail-closed quota, upstream error sanitization/no retries, defensive normalization, timezone conversion, and strict RPC handling. The 18 existing tests, TypeScript check, and Next.js production build also passed. SQL concurrency and the deployed endpoint remain unverified. A later single local live provider request succeeded as recorded above.

## Local example media and Common Issues

At the user's subsequent request, the local example now includes the supplied roadside photo and a browser-compatible MP4 of the station across the street. `StopExampleGuide` is rendered in the demo journey and stop detail for canonical stop 27136, Route 94 toward Chestnut Hill only. The Common Issues entry explicitly distinguishes the two locations and attributes the account to the contributor. There is no claim of independent media verification or arrival-photo coverage.

The supplied files are in `public/stop-examples/` and ignored by its local `.gitignore`; they have not been published or committed. Deployment must provision those assets in hosted storage or an explicitly approved distribution before enabling this example on another machine. This is curated example content, not a new generic video-upload or issue-editing database workflow. Existing shared-library load errors remain visible separately; they do not hide the example guidance.

Verified in the local browser: boarding image loaded, Common Issues text visible, station MP4 playback progressed successfully. Typecheck, existing tests and production build passed during implementation. No further Transitland calls were made.

The user subsequently supplied a Chestnut Hill Loop screenshot. It now appears on the loop stop detail and the demo arrival step, preserving the visible jacorbett1970 / February 2024 / Google Maps attribution. It is explicitly a destination-area reference, not a verified photograph of the live result's Bethlehem Pk & Summit St alighting point. Its Common Issues entry explains that distinction. The screenshot remains local and ignored alongside the other example media. Image loading and the new entry were verified in the browser; TypeScript passed.

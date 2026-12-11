# PictoGuide implementation plan

## Product decision

Build a mobile-friendly web app for SEPTA Route 94, initially focused on the Fort Washington to Chestnut Hill corridor. The official schedule identifies Bethlehem Pk and Station Av (Fort Washington Station) and Chestnut Hill Loop. Verify directional stop identifiers against current SEPTA data before seeding; schedule timing points are not a complete stop inventory.

Two user flows share the same stop/photo records:

1. Rider requests transit directions and sees stop photos next to boarding and alighting steps.
2. Contributor searches a stop, uploads a photo, supplies category/caption, and maintains their contribution. The photo subsequently appears in matching journeys.

Start with clearly labeled placeholders. Uploaded-at time and contributor display name are mandatory. Captured-at time is optional and distinct from uploaded-at time. Never label upload time as verification time.

## Session ownership

This chat remains the coordinator. Prepare the shared scaffold and contracts before starting implementation sessions. All sessions may share this checkout only with the following file ownership; do not switch branches, reset, or commit another session's changes. Separate worktrees can be introduced if requested.

| Session | Owns | Deliverable |
| --- | --- | --- |
| Coordinator | package/config files, app/layout.tsx, app/page.tsx, app/globals.css, src/contracts/**, integration and README | Scaffold, frozen shared contracts, landing/navigation, integration, final checks and demo |
| A: Stops and photos | supabase/**, src/lib/data/**, src/lib/supabase/** | Schema, directional stop seed, auth/storage policies, typed repository implementation, coverage view |
| B: Contributor experience | app/stops/**, src/components/stops/** | Stop search, stop details, upload/tag/edit/remove UI, attribution and timestamps |
| C: Visual journeys | app/journey/**, app/api/directions/**, src/lib/routing/**, src/components/journey/** | Server-side Google request, response normalization, stop matching, inline photo journey UI |

Coordinator handles Dreambase setup after the core flow is working. Sessions propose shared contract changes to the coordinator rather than editing shared files independently. New dependencies go through the coordinator to avoid lockfile collisions.

## Shared contracts to freeze before launch

Use UUID internal IDs and a unique agency + source stop ID pair. Preserve source stop IDs as strings. Never equate a provider stop name with a canonical stop ID.

- Stop: id, agency, sourceStopId, name, latitude, longitude.
- RouteStop: routeId, stopId, directionId, headsign, sequence, patternId when available. Direction belongs to route service; do not assume every route uses the same direction semantics.
- Photo: id, stopId, storagePath, caption, category (boarding_point / landmark / entrance), optional routeId and headsign, contributorId, uploadedAt, optional capturedAt, status (active / flagged / removed).
- Public contributor profile: id, displayName. Do not return email addresses in public photo responses.
- Journey: source (google / demo), steps, warnings.
- JourneyStep: id, kind (walk / transit), instruction, optional routeLabel/headsign, boarding and alighting locations, optional matched canonical stop IDs, matchStatus (confirmed / unmatched / ambiguous).
- Repository operations: searchStops(query, routeId), getStop(id), listPhotos(stopId), uploadPhoto(input), updatePhoto(id, input), removePhoto(id), flagPhoto(id).
- POST /api/directions: origin and destination coordinates plus optional departure time. Return the normalized Journey contract. Use a small curated place selector initially; free-text address autocomplete is out of scope.

Coordinator defines exact TypeScript signatures in src/contracts before the implementation sessions start. Both UI sessions can work with typed fixtures until Session A is ready.

## Stop and photo matching

Google transit stop names/coordinates may differ from SEPTA identifiers. Match using agency, route, headsign/direction, coordinates, and stop name together. For the first demo, manually verify explicit mappings for the chosen boarding/alighting stops. A nearest-stop result alone must not attach a photo on the opposite side of the street.

Ambiguous or unsupported stops show an honest no-photo state. Photos may be route/direction-specific; select only compatible photos when this metadata is present. Do not claim an entire returned journey is Route 94 if Google returns another route. Prefer a journey that actually uses 94; otherwise display the actual result and explain the limited photo coverage.

Google calls run server-side. Keep the Google API key and Supabase service-role credentials out of browser bundles. Check applicable Google display/attribution and storage requirements during integration. Do not persist raw Google responses by default.

## Data and upload behavior

- Public read access for active stop photos and public contributor names.
- Authenticated uploads; contributor identity and uploadedAt come from trusted auth/server/database state, not editable form fields.
- Owners can edit/remove their photos; other users can flag them. Database and Storage policies enforce ownership.
- Use a simple demo contributor sign-in rather than building account management screens.
- Validate image type and size; use a modest upload limit and image previews. Do not use original filenames as trusted storage paths.
- Placeholder artwork is labeled and excluded from real-photo coverage metrics.
- Real photos supplied by the user are uploaded to Storage; avoid committing them to the public repository by default.

## 90-minute execution budget

| Time | Coordinator | Session A | Session B | Session C |
| --- | --- | --- | --- | --- |
| 0–10 | Scaffold, contracts, credentials check | Prepare schema/seed approach | Prepare screens | Verify Google transit response feasibility |
| 10–40 | Resolve interface questions; demo assets | Schema, seed, Storage/Auth policies, repository | Search/details/upload against fixtures | Directions endpoint and journey UI |
| 40–60 | Integrate and resolve blockers | Real persistence + permission checks | Wire repository and owner edits | Wire stop matching and photos |
| 60–75 | Dreambase coverage dashboard if core works | Coverage view/support | Mobile and error-state polish | Live/demo states and error handling |
| 75–90 | Freeze, verify, rehearse | Fix integration bugs only | Fix integration bugs only | Fix integration bugs only |

At minute 10, decide whether live Google credentials are usable. At minute 40, all sessions must expose a runnable vertical slice. At minute 60, prioritize the upload-to-journey loop over new features. Reserve the final 15 minutes for verification.

If Google setup is blocked, use an explicitly labeled hand-authored demo journey referencing real verified stops. This is a fallback demo, not completion of live Google integration; track the missing integration explicitly.

## Acceptance checks

1. Search Route 94 stops and distinguish directional boarding locations.
2. Upload a photo, save a caption/category, refresh, and see the persisted image with uploader and upload time.
3. Edit/remove an owned photo; verify another contributor cannot modify it.
4. Obtain a Google transit journey and show a photo at a correctly matched boarding/alighting stop.
5. Unsupported or ambiguous stops never receive a guessed photo.
6. Placeholder, missing-photo, upload-error, and directions-error states are clear on a phone-sized screen.
7. Build/type checks pass and no secrets appear in tracked files or client bundles.

## Suggested session kickoff prompts

### A — Stops and photos

Read README.md, this plan, and src/contracts. Implement only the Stops and photos ownership area. Seed verified SEPTA Route 94 stops for Fort Washington to Chestnut Hill, implement Supabase data/auth/storage policies and the agreed repository interface, and add a coverage view excluding placeholders. Report configuration prerequisites and verify persistence and ownership enforcement. Coordinate shared interface changes with the coordinating chat.

### B — Contributor experience

Read README.md, this plan, and src/contracts. Implement only the Contributor experience ownership area. Build a mobile-friendly stop search/details/upload flow with category, caption, contributor display name, upload time, and owner edit/remove controls. Start against typed fixtures, then wire Session A's repository. Label placeholders clearly. Coordinate shared interface changes with the coordinating chat.

### C — Visual journeys

Read README.md, this plan, and src/contracts. Implement only the Visual journeys ownership area. Build server-side Google transit routing and normalize the result into the shared Journey contract. Show inline stop photos using conservative verified matching. Start with curated origin/destination choices in the Route 94 corridor. Clearly distinguish live Google and hand-authored demo journeys, and report any unresolved API setup. Coordinate shared interface changes with the coordinating chat.

## Dependencies to arrange

- Supabase project URL, publishable key, and authorized project configuration access.
- Google Cloud project with Routes API enabled and server-side credentials/billing configured.
- Dreambase connection to Supabase for the optional coverage dashboard.
- User-supplied real stop photos and preferred public contributor display name.

Never put secrets in session kickoff prompts or commit them. No live tracking, routing engine, image recognition, social features, or complex transfer support in this timebox.

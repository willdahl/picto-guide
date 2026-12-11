# Integrated QA — 2026-12-10

## Automated

- TypeScript check passed.
- Production build passed: landing, about/privacy, stop browser/details, journey planner, and directions endpoint.
- Data/routing suite: 18 passing checks, including IndexedDB persistence/ownership, file validation, official seed evidence, directional matching, response normalization, input bounds, demo labeling, and secret-safe upstream failures.
- `fake-indexeddb` is now a committed dev dependency so `npm test` runs the persistence check without separate setup. Earlier session reports describe an optional adapter used before integration.

## Browser

Tested at `http://127.0.0.1:3000` using the in-app browser:

1. Search Fort Washington: both directional records appear.
2. Filter toward Chestnut Hill: only canonical stop 27136 remains.
3. Set contributor display name, upload a labeled synthetic PNG, and save its caption/category.
4. Reload: photo, caption, contributor and uploaded date persist.
5. Generate the explicit demo journey: the same photo appears at the Fort Washington boarding stop, while Chestnut Hill shows a no-photo state.
6. Request live routing without a key: clear configuration error, no silent demo fallback.
7. Edit the photo caption and verify the rendered change.
8. Remove the synthetic photo and verify it no longer appears in the stop library.
9. Change contributor display name and verify the new name.
10. Inspect the journey and stop-detail layouts at 390px width: no horizontal overflow. Restore the normal viewport after testing.

Synthetic uploaded fixture was removed. No user photos or secrets were committed. Homepage screenshot is retained outside the repository as the chat preview artifact.

## Not yet verified

- Real Supabase migration execution, anonymous auth, Storage, and two-user RLS enforcement require a configured project.
- A real Google Routes response and its provider stop/headsign spellings require a configured server API key.
- Dreambase is not connected; the `photo_coverage` view and setup instructions are ready.
- No public app deployment has been made. The GitHub repository is public; the app is run locally with `npm run dev`.

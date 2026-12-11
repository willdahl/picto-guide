# PictoGuide

**SEE** where you are going

PictoGuide augments transit directions with community-contributed photos of the actual boarding points, stops, and landmarks. Built for a 90-minute Dreambase and Supabase hackathon.

## MVP

- SEPTA Route 94 corridor from Fort Washington to Chestnut Hill.
- Browse/search stops; upload, tag, caption, and maintain stop photos.
- Display upload time and contributor attribution.
- Show matching stop photos inline with Google Routes transit directions.
- Clearly labeled placeholders until real photos are supplied.
- Optional Dreambase dashboard showing photo coverage and maintenance needs.

The app runs without credentials in an explicitly labeled browser-local demo. Stop photos persist in IndexedDB and appear inline in hand-authored demo journeys. Supabase and Google integration code is implemented; live service verification requires configuring those projects.

See [the parallel implementation plan](docs/IMPLEMENTATION_PLAN.md) for ownership, integration contracts, checkpoints, and acceptance criteria.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No environment file is needed for the demo.

1. Open **Explore stops** and choose Fort Washington, **Toward Chestnut Hill** (stop 27136).
2. Set a public contributor display name, upload a JPG/PNG/WebP up to 5 MB, and add a helpful caption.
3. Open **Plan a journey** and select **Explore demo journey**.
4. The new photo appears at the boarding stop. Refreshing the page preserves the contribution in this browser.

Demo contributions are local to the browser and origin (localhost and 127.0.0.1 have separate storage). They are not uploaded to a shared service. Clearing site storage removes them. The four seeded stop records represent three southbound points and one opposite-direction stop, not every stop on Route 94.

## Connect live services

Copy `.env.example` to `.env.local` and fill in the relevant values, then restart the dev server.

- **Supabase:** Follow [database, Storage and anonymous Auth setup](supabase/README.md). Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Do not use a service-role key in the browser. The data adapter selects Supabase when both values are configured.
- **Google Routes:** Enable Routes API and billing in your Google Cloud project; set server-only `GOOGLE_MAPS_API_KEY`. Select **Live transit directions** in the app. Missing credentials show an error; the app does not silently substitute demo directions.
- **Dreambase:** Connect the Supabase project, then use the `photo_coverage` view for stops with no real photos and latest upload dates. Dreambase connection is not required to run the app.

Live Google matching is intentionally conservative: agency, route, headsign, stop name, and coordinates must agree with verified SEPTA data. Unmatched stops show an empty state rather than the wrong photo. Actual provider name/headsign variants still require verification with a live response.

## Hosting

Vercel is the deployment target. See [Vercel setup](docs/VERCEL.md) for project settings and environment variables. The Transitland integration is a separate workstream; its key stays server-only and live calls remain off until quota controls are ready.

## Checks

```sh
npm run typecheck
npm test
npm run build
```

Database/Storage permission policies must be verified against the configured Supabase project before public deployment. See the setup guide for a two-contributor ownership check. The Node IndexedDB lifecycle test uses the included test-only `fake-indexeddb` dependency; it runs with the rest of the suite.

## Stack

Next.js + TypeScript, Supabase Postgres/Auth/Storage, server-side Google Routes API integration, and Dreambase analytics.

Keep credentials in ignored local environment files. Never commit API keys, service-role credentials, or private uploads.

## Reference data

- [SEPTA Route 94 schedule](https://schedules.septa.org/current/94.pdf)
- [SEPTA APIs](https://api.septa.org/)
- [SEPTA GTFS downloads](https://www3.septa.org/developer/)
- [Google Routes transit documentation](https://developers.google.com/maps/documentation/routes/transit-route)

Photos and journey fixtures must be identified as real, placeholder, or demo data. Placeholder images must never imply that they depict a real stop.

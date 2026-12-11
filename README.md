# PictoGuide

Know what your stop looks like before you get there.

PictoGuide augments transit directions with community-contributed photos of the actual boarding points, stops, and landmarks. Built for a 90-minute Dreambase and Supabase hackathon.

## MVP

- SEPTA Route 94 corridor from Fort Washington to Chestnut Hill.
- Browse/search stops; upload, tag, caption, and maintain stop photos.
- Display upload time and contributor attribution.
- Show matching stop photos inline with Google Routes transit directions.
- Clearly labeled placeholders until real photos are supplied.
- Optional Dreambase dashboard showing photo coverage and maintenance needs.

The repository currently contains the implementation plan; application implementation has not started.

See [the parallel implementation plan](docs/IMPLEMENTATION_PLAN.md) for ownership, integration contracts, checkpoints, and acceptance criteria.

## Planned stack

Next.js + TypeScript, Supabase Postgres/Auth/Storage, server-side Google Routes API integration, and Dreambase analytics.

Keep credentials in ignored local environment files. Never commit API keys, service-role credentials, or private uploads.

## Reference data

- [SEPTA Route 94 schedule](https://schedules.septa.org/current/94.pdf)
- [SEPTA APIs](https://api.septa.org/)
- [SEPTA GTFS downloads](https://www3.septa.org/developer/)
- [Google Routes transit documentation](https://developers.google.com/maps/documentation/routes/transit-route)

Photos and journey fixtures must be identified as real, placeholder, or demo data. Placeholder images must never imply that they depict a real stop.

# Tasks: Admin image size hints

- [x] Update upload labels in collections (Awards, CaseStudies, NewsPosts, PodcastEpisodes, Solutions, TrustedLogos)
- [x] Update upload labels in globals (About, Contact, DigitalEngineering, Footer, Hero, Locations, StrategicAdvisory, StrategicGrowth)
- [x] Static type check: `pnpm exec tsc --noEmit` — no errors in the 14 edited files; the run still reports pre-existing errors in seed/data/pipeline files (Payload `draft` option typing, missing `pg` types) unrelated to this change
- [ ] Manual admin check (not done by the agent)

## Handoff

Labels only; no schema, migration, generated types or import map change needed.

# Decision and Change Log: YouTube and Vimeo video list

Project: Unlocked Ventures

| Date       | Actor       | Type         | Summary and scope                                                                                                                                          | Evidence or link                                    |
| ---------- | ----------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 2026-12-14 | User        | decision     | Feature requested: admins add multiple YouTube and Vimeo links; videos shown on a dedicated page under the YouTube menu.                                   | User message                                        |
| 2026-12-14 | Claude Code | decision     | Proposed flow (collection + page global + page + modal player, no categories). User replied "do it".                                                       | Conversation                                        |
| 2026-12-14 | Claude Code | decision     | Route `/youtube` instead of the proposed `/videos`, following the user's empty `youtube` route, component and unit folders.                                | Folders created 2026-12-14 12:14                    |
| 2026-12-14 | Claude Code | decision     | Menu item is added by editors in Header menu; no seed touches navigation.                                                                                  | AGENTS.md § Header menu inheritance                 |
| 2026-12-14 | Claude Code | change       | CSP gains `frame-src` for youtube-nocookie, youtube and player.vimeo. This also unblocks existing article `MediaEmbed` iframes.                            | `src/middleware.ts`                                 |
| 2026-12-14 | Claude Code | change       | Collection, global, loader, page, RBAC, additive SQL and migration implemented.                                                                            | See `tasks.md` T1–T10                               |
| 2026-12-14 | Claude Code | verification | Type and import-map generation, `tsc`, Prettier, parser samples, SQL compared with the generated Drizzle schema. No database, browser or automated tests. | `tasks.md` § Check results                          |
| 2026-12-14 | User        | decision     | Asked for drag-and-drop ordering of videos in the admin.                                                                                                   | Conversation                                        |
| 2026-12-14 | Claude Code | change       | Switched Videos to Payload `orderable`; removed `sortOrder`; SQL adds `_order` + index (also via ADD COLUMN IF NOT EXISTS for local tables). Types regenerated; import map unchanged; tsc and Prettier clean for changed files. | `src/collections/Videos.ts`, `scripts/ensure-videos.sql` |
| 2026-12-14 | User        | decision     | Videos belong in the admin Dynamic Zone, not Pages.                                                                                                        | Conversation                                        |
| 2026-12-14 | Claude Code | change       | New admin group `Videos` inside Dynamic Zone (`editor-guide.ts`, `build-admin-sections.ts`). YouTube page global stays in Pages, like Podcast list page. | `src/admin/`, `src/collections/Videos.ts` |

## Verification details

No schema command or seed ran against any database. `payload generate:db-schema` wrote
`src/payload-generated-schema.ts` for comparison only; the file was deleted afterwards.
- 2026-12-17: The earlier /youtube breadcrumb edit was no longer in the file. At the user's request, added a shared `src/components/site/breadcrumb.tsx` (nav/ol, links #5F6368 with teal hover underline and focus ring, current page teal #1CACAE with aria-current) and used it for all 11 site breadcrumbs: YouTube, About, Contact, Podcast list and episode, Insights list and article, Our successes list and case study, Solutions intro and article. Unused `next/link` imports removed. Style differences dropped: Podcast episode and About were text-sm, Contact had a 1440px text-box trim. Checks: tsc has no errors in components/site; Prettier clean on files that were clean at HEAD (others left unformatted, only the new lines tidied). Not checked in a browser: the local app container runs a built image without these changes.

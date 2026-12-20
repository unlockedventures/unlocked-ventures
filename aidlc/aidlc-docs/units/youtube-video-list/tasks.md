# Tasks: YouTube and Vimeo video list

Project: Unlocked Ventures

| ID  | Task                                                                                              | Status | Evidence or notes                                         |
| --- | ------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------- |
| T1  | Shared link parser `parseVideoLink` / `videoEmbedSrc` in `src/lib/media-embed.ts`                 | done   | Sample URLs checked with `tsx` (see audit)                |
| T2  | Defaults, thumbnail and oEmbed helpers `src/lib/video-links.ts`                                   | done   | FR-3, FR-4, FR-7                                          |
| T3  | `videos` collection with validation and save hook `src/collections/Videos.ts`                     | done   | FR-1–FR-3, AC-1, AC-2                                     |
| T4  | `custom.publicReadWhere` support in `collectionRBAC`                                              | done   | AC-4                                                      |
| T5  | `youtube-page` global `src/globals/YoutubePage.ts`                                                | done   | FR-4                                                      |
| T6  | Register in `payload.config.ts`, `resources.ts`, `editor-guide.ts`                                | done   |                                                           |
| T7  | Loader, site resource, hook, route `/youtube`, view, gallery and dialog                           | done   | FR-5, FR-6, AC-3, AC-5, AC-6                              |
| T8  | CSP `frame-src` in `src/middleware.ts`; `/youtube` in sitemap                                     | done   | FR-8                                                      |
| T9  | `scripts/ensure-videos.sql`, migration `20261214_120000_videos`, `ensure-schema.mjs` list         | done   | Compared with `payload generate:db-schema` output         |
| T10 | Generate types and import map                                                                     | done   | Types updated; import map unchanged                       |
| T11 | Static checks                                                                                     | done   | See below                                                 |
| T13 | Drag-and-drop order: `orderable: true`, drop `sortOrder`, loader sorts by `_order`, SQL `_order` column + index | done   | User request 2026-12-14; schema re-compared with `generate:db-schema` |
| T14 | Admin nav: Videos collection under Dynamic Zone (new `adminGroups.videos`) | done   | User request 2026-12-14 |
| T12 | Run SQL on a local DB, add videos in admin, check `/youtube` and anonymous `/api/videos`          | todo   | Docker was not running; needs a local database            |

## Completion checks

- [x] Requested behavior implemented with existing framework and brand patterns.
- [x] Persisted editor content, slugs, routes and relationships preserved.
- [x] Server-side authorization enforced for affected operations.
- [x] Additive migration/compatibility SQL and rollout notes provided.
- [x] Required Payload types/admin import map generated using documented commands.
- [ ] Manual checks in admin and browser (T12).
- [x] Remaining limitations recorded.

## Check results (2026-12-14)

- `pnpm generate:types`: OK (adds `Video`, `YoutubePage`).
- `pnpm generate:importmap`: OK, no new imports.
- `pnpm payload generate:db-schema` (temporary output, deleted): `videos`, `youtube_page`,
  `enum_videos_provider` and `payload_locked_documents_rels.videos_id` match `ensure-videos.sql`.
- `tsc --noEmit`: no errors in new or changed files; 20 existing errors remain in untouched files
  (seeds, `upload-public-file.ts`, an older migration, `pipeline/sync-episode.ts`).
- `prettier`: new files formatted. `media-embed.ts`, `use-site-queries.ts` and the sitemap route
  were not Prettier-clean before this change and were left as they were.
- Link parser: 10 YouTube/Vimeo forms parse; short IDs, other hosts and non-URLs return null.
- ESLint: not run — config fails to load (`@eslint/eslintrc` not installed), as before.
- Not run: SQL against a database, dev server, admin save (oEmbed), browser playback, automated tests.

## Handoff notes

### 2026-12-14 — Claude Code

- Next: start Docker (`pnpm dev` runs `ensure-schema`), add one YouTube and one Vimeo link, drag
  them into a new order, open `/youtube` and confirm the order, play both, untick Published and
  confirm the card disappears.
- A local database created before T13 keeps an unused `sort_order` column (harmless); its rows
  have no `_order` until dragged once.
- After deploy: grant **Videos** and **YouTube page** to non-super-admin roles, then add a
  **YouTube** item linking to `/youtube` in Header menu.

### 2026-12-18 — Claude Code (player modal fix, branch `fix/youtube-video-dialog`)

- Bug seen on production `/youtube`: on a short viewport the modal grew taller than the screen,
  the `<dialog>` showed its own scrollbar, the close button scrolled away, and the page behind
  still scrolled.
- Fix in `src/components/site/youtube/video-gallery.tsx`: modal width is
  `min(100vw - 2rem, 1100px, (100dvh - 52px - 2rem) * 16/9)`, so the 16:9 player and its 52px
  header always fit; `max-h-none overflow-hidden`; the title truncates to one line; page scroll is
  locked on `<html>` while a video is open and restored on close.
- Checks: Prettier clean; `tsc --noEmit` shows no errors in this file; Tailwind compiles the new
  width class to the expected CSS. Not checked in a browser.

# Plan: YouTube and Vimeo video list

Project: Unlocked Ventures

## Approach

Follow the Podcast listing pattern: a collection for the items, a global for the page copy, a
`get-*` loader registered as a site resource, a page route that prefetches it, and a client
view. Link parsing lives in one shared helper used by the collection hook, the loader and the
existing `MediaEmbed`.

## Affected files and design

| Area                  | Change and paths                                                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public site           | `src/app/(frontend)/(site)/youtube/page.tsx`, `src/components/site/views/youtube-page-view.tsx`, `src/components/site/youtube/video-gallery.tsx`, `src/data/get-youtube-page.ts`, query keys/loaders/hook, sitemap entry |
| CMS and admin         | `src/collections/Videos.ts` (`orderable: true` drag-and-drop; beforeChange parses link and fills title via oEmbed), `src/globals/YoutubePage.ts`, register in `payload.config.ts`, admin order in `editor-guide.ts`; Videos listed under Dynamic Zone via `build-admin-sections.ts`                                   |
| Server and access     | `resources.ts` adds `videos` and `youtube-page`; `collectionRBAC` honours an optional `custom.publicReadWhere` so anonymous reads return published rows only                                                       |
| Shared helpers        | `src/lib/media-embed.ts` gains `parseVideoLink` and reuses it in `youtubeEmbedSrc`/`vimeoEmbedSrc`; `src/lib/video-links.ts` holds thumbnail and oEmbed helpers plus page defaults                                    |
| Security headers      | `src/middleware.ts` adds `frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com`                                                                                     |
| Data                  | `scripts/ensure-videos.sql` (create tables/enum, nullable lock column), migration `20261214_120000_videos`, add to `ensure-schema.mjs`                                                                             |

## Content compatibility and rollout

All SQL is `CREATE … IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS` (nullable, no default) and
guarded constraints. No seed is added to `onInit`. After deploy, editors grant the new
permissions to non-super-admin roles, add videos, then add a **YouTube** item to Header menu.

## Generated outputs

- `pnpm generate:types`: required (new collection and global).
- `pnpm generate:importmap`: run; no new admin components expected.

## Failure handling and recovery

- Unparseable link: validation error, nothing saved.
- oEmbed failure or timeout: ignored when a title was typed; otherwise the editor is asked to type
  one. Vimeo cards fall back to the brand placeholder.
- Rollback: reverting code leaves the empty new tables in place, which is harmless.

## Verification strategy

TypeScript (`tsc --noEmit`) on changed files, Prettier on new files, type and import-map
generation. If a local database is available: run the ensure SQL, add a YouTube and a Vimeo
link in admin, check `/youtube` and `/api/videos` anonymously.

## Operations impact

New outbound HTTPS calls from the app to `youtube.com/oembed` and `vimeo.com/api/oembed.json` on
editor saves only. No new configuration.

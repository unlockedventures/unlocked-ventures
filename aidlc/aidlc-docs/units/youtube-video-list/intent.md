# Intent: YouTube and Vimeo video list

Project: Unlocked Ventures

- Status: active
- Ticket or issue: none provided

## Business goal

Administrators can share YouTube and Vimeo videos on the site without a developer. They paste
links in the admin panel; visitors see the videos on one page reached from the **YouTube** menu
item and can play them without leaving the site.

## Users and stakeholders

- Content editors and Super Admins who add, order, hide and remove videos.
- Visitors who browse and play the videos.

## Scope

- Included: a `videos` collection (YouTube and Vimeo links), a `youtube-page` global for the
  page copy and SEO, the public page at `/youtube` with an in-page player, RBAC resources, an
  additive schema script and migration, a CSP `frame-src` for the two players, and a sitemap entry.
- Excluded: categories or filters, a homepage section, other video providers, uploading video
  files, and automatic creation of the Header menu item (editors add it in Header menu).

## Affected areas

- CMS: `src/collections/Videos.ts`, `src/globals/YoutubePage.ts`, `src/payload.config.ts`,
  `src/access/resources.ts`, `src/access/rbac.ts`, `src/admin/editor-guide.ts`.
- Public site: `src/app/(frontend)/(site)/youtube/page.tsx`, `src/components/site/youtube/`,
  `src/components/site/views/youtube-page-view.tsx`, `src/data/get-youtube-page.ts`,
  `src/lib/query/*`, `src/hooks/queries/use-site-queries.ts`, `src/app/sitemap.xml/route.ts`.
- Shared helpers: `src/lib/media-embed.ts`, `src/lib/video-links.ts`.
- Security headers: `src/middleware.ts`.
- Schema: `scripts/ensure-videos.sql`, `src/migrations/20261214_120000_videos.ts`,
  `scripts/ensure-schema.mjs`.

## Constraints

- Additive schema only: new tables, plus a nullable `videos_id` column on
  `payload_locked_documents_rels`. No existing rows are changed.
- No startup seed; the page works from code defaults until editors fill in the global.
- Existing menu content is not touched.

## Success criteria

- An editor pastes a YouTube or Vimeo link and saves; the video appears on `/youtube`.
- Invalid links are rejected with a clear message.
- Hidden (unpublished) videos do not appear on the page or in anonymous API reads.
- Clicking a card plays the video in a dialog on the page.

## Risks and open questions

- Title and Vimeo thumbnail auto-fill call the public oEmbed endpoints when an editor saves. If
  the server cannot reach them, the editor must type a title, and Vimeo cards fall back to the
  brand placeholder image.
- Private or embed-disabled videos will show the provider's own error inside the player.

# Requirements: YouTube and Vimeo video list

Project: Unlocked Ventures

## Functional requirements

- FR-1: The admin has a **Videos** collection. Each row has a required video link, an optional
  title (auto-filled), an optional description, an optional thumbnail upload and a Published
  checkbox (default on). Editors set the order by dragging rows in the Videos list
  (Payload `orderable`, stored in `_order`); new videos go to the end.
- FR-2: Accepted links: `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`,
  `youtube.com/live/`, `youtube.com/embed/`, `vimeo.com/<id>`, `vimeo.com/<id>/<hash>` and
  `player.vimeo.com/video/<id>`. Anything else is rejected on save with a clear message.
- FR-3: On save, the provider and video ID are stored read-only. When the title is empty, it is
  filled from the provider's oEmbed response; Vimeo also stores its thumbnail URL from oEmbed.
- FR-4: A **YouTube page** global holds the SEO title and description, breadcrumb labels, heading,
  intro, "see more" label and empty-state text. Every field has a default, so the page renders
  before an editor saves the global.
- FR-5: `/youtube` shows published videos in the dragged order as a responsive card grid (1/2/3
  columns), nine at a time with a "See more" button.
- FR-6: Clicking a card opens a modal dialog that plays the video
  (`youtube-nocookie.com` or `player.vimeo.com`). Closing the dialog stops playback.
- FR-7: Card images use, in order: the uploaded thumbnail, the YouTube or Vimeo thumbnail, the
  brand placeholder.
- FR-8: `/youtube` is listed in `sitemap.xml`.
- FR-9: Editors add the **YouTube** menu item themselves in Header menu, linking to `/youtube`.

## Content and compatibility

- No existing collection, global, route or menu row changes.
- The existing `MediaEmbed` in news articles keeps working and also benefits from the new CSP
  `frame-src`, which previously blocked its iframes.

## Authorization and data protection

- Collection and global are wrapped by `collectionRBAC` and `globalRBAC` and are listed in
  `permissionResources`, so roles get explicit create/read/update/delete on `videos` and update
  on `youtube-page`.
- Anonymous reads of `videos` return only published rows. Signed-in reads follow role
  permissions.

## Quality requirements

- The iframe is created only after a click. Cards use lazy-loaded images in a vertical grid.
- Keyboard: cards are buttons; the dialog uses native `<dialog>` (focus trap, Esc closes) and has
  a labelled close button.
- oEmbed lookups time out after 5 seconds and never block a save that has a typed title.

## Acceptance criteria

- AC-1: Given an editor with create permission on Videos, when they save a valid YouTube link
  with no title, then the row stores provider `youtube`, the video ID and the video's title.
- AC-2: Given an invalid link such as `https://example.com/x`, when the editor saves, then the save
  fails with "Paste a YouTube or Vimeo video link".
- AC-3: Given published and unpublished videos, when an anonymous visitor opens `/youtube`, then
  only published videos show, in the order set by dragging.
- AC-4: Given an anonymous request to `/api/videos`, then unpublished rows are not returned.
- AC-5: Given a card, when the visitor clicks it, then a dialog opens and the video plays; when they
  press Esc or the close button, then the dialog closes and playback stops.
- AC-6: Given no videos, when a visitor opens `/youtube`, then the empty-state text shows.

## Open questions

| ID  | Question                         | Answer or evidence                                                       | Status   |
| --- | -------------------------------- | ------------------------------------------------------------------------ | -------- |
| Q1  | Route `/videos` or `/youtube`?   | User scaffolded `youtube` folders for the route and components.          | resolved |
| Q2  | Modal playback or link out?      | Modal (proposed default; user said "do it").                             | resolved |
| Q3  | Categories or homepage section?  | Not in scope (proposed default; user said "do it").                      | resolved |

## Assumptions

- Payload marks `orderable` as experimental; its API may change in a later Payload release.

- The VPS can reach `youtube.com` and `vimeo.com` for oEmbed. If not, editors type titles.

## Verification constraints

No task-specific instruction. Run type generation, import map, TypeScript and Prettier checks.
Browser and database checks depend on a local database being available.

# Intent: LinkedIn post sharing

Project: Unlocked Ventures

- Status: active (Phase 2 of 4)
- Ticket or issue: none provided

## Business goal

Editors write a post once in the admin. It appears on the site at `/linkedin` and, in later
phases, is published to LinkedIn automatically from the same form.

## Users and stakeholders

- Content editors and Super Admins who write, date, hide and remove posts.
- Visitors who read the posts on the site.
- Owners of the LinkedIn company page and personal profiles that later phases post to.

## Scope

| Phase | Work                                                                     | LinkedIn access needed            |
| ----- | ------------------------------------------------------------------------ | --------------------------------- |
| 1     | `linkedin-posts` collection, `linkedin-page` global, `/linkedin`, embeds | None                              |
| 2     | Connect a personal profile; publish text, images and article links to it | Share on LinkedIn (self-serve)    |
| 3     | Publish to the company page                                              | Community Management API (vetted) |
| 4     | Video, document, poll and scheduled posts                                | Same as phases 2 and 3            |

- Included now: Phases 1 and 2.
- Excluded: reading a feed of posts from the LinkedIn API (see Constraints), syncing edits or
  deletes to LinkedIn, and automatic creation of the Header menu item.

## Constraints

- LinkedIn's restricted-use policy bars using Community Management API data to show a feed of
  company updates on the company's website. The site therefore shows content stored in Payload,
  plus LinkedIn's own embed for posts made directly on LinkedIn.
- Additive schema only: new tables, plus one nullable column on `payload_locked_documents_rels`.
- No startup seed. Existing menu content is not touched.

## Success criteria

- A post written in the admin shows on `/linkedin`, newest first.
- A pasted LinkedIn post address shows as LinkedIn's embed.
- Unpublished posts are absent from the page and from anonymous API reads.

## Risks and open questions

- Embeds load from linkedin.com, which may set cookies, and only work for posts visible to anyone.
- Community Management API approval time is outside the project's control (Phase 3).

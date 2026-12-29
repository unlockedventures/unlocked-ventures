# Requirements: LinkedIn post sharing

Project: Unlocked Ventures

Phases 1 and 2. Phases 3–4 get their own requirements here when they start.

## Functional requirements

- FR-1: The admin has a **LinkedIn posts** collection. Each row is either a post written here or a
  post that is already on LinkedIn.
- FR-2: A written post has text (required, at most 3000 characters) and one optional attachment
  type: up to 20 images, or an article link with title, description and picture.
- FR-3: An existing post needs a LinkedIn post address or LinkedIn's embed code. Other addresses
  are rejected with a clear message. The address is stored without tracking parameters.
- FR-4: A written post may also carry its LinkedIn address, shown as "View on LinkedIn". An embedded
  post always shows this link, because clicks inside LinkedIn's embed cannot be changed.
- FR-5: The admin title is filled from the text when left empty. It is not shown on the site.
- FR-6: A **LinkedIn page** global holds SEO, breadcrumb, heading, intro and labels, with defaults.
- FR-7: `/linkedin` lists published posts, newest first by post date, nine at a time.
- FR-8: `/linkedin` is in `sitemap.xml`. Editors add the menu item themselves in Header menu.

### Phase 2: personal profiles

- FR-20: **LinkedIn accounts** in the admin has a Connect button that starts LinkedIn sign-in. The
  callback saves the profile name, expiry date and encrypted access token.
- FR-21: A written post has a **Post to LinkedIn** panel: choose a connected profile and who can see
  the post (Anyone, Connections only), then save and send with one button.
- FR-22: Text, one image, several images and article links are sent. Pictures LinkedIn does not
  accept (WebP, AVIF, SVG, oversized) are converted first.
- FR-23: Each send shows Sending, Published, Failed or Check needed. Failed can be sent again. Check
  needed (LinkedIn's answer never arrived) is sent again only after the editor confirms.
- FR-24: A published post is not sent twice to the same profile.
- FR-25: After a public send, the LinkedIn address is saved on the post for View on LinkedIn.
- FR-26: The admin warns seven days before a connection expires and when it has expired.

## Authorization and data protection

- Connecting needs create or update permission on LinkedIn posts. Only the user who connected a
  profile can post to it, Super Admins included. Users see their own connections; Super Admins see
  and can remove all of them, without tokens.
- Tokens are stored with AES-256-GCM (`LINKEDIN_TOKEN_KEY`) and no API returns them.

- Both resources use `collectionRBAC` / `globalRBAC` and appear in the role permission editor.
- Anonymous reads of `linkedin-posts` return published rows only.

## Acceptance criteria

- AC-1: Given a written post, when it is saved as published, then its text shows on `/linkedin`.
- AC-2: Given `https://example.com/x` as the LinkedIn address, when saved, then the save fails.
- AC-3: Given a LinkedIn post address, when saved, then `/linkedin` shows LinkedIn's embed.
- AC-4: Given an unpublished post, then it is absent from `/linkedin` and anonymous
  `/api/linkedin-posts`.
- AC-5: Given posts with different dates, then the newest is first.
- AC-6: Given no posts, then the empty-state text shows.

- AC-20: Given a finished LinkedIn sign-in, then the profile is listed and no API response holds
  its token; given a wrong or missing `state`, then nothing is saved.
- AC-21: Given a connected profile, when a post is saved and sent, then its text, pictures or article
  reach LinkedIn once and the panel shows Published.
- AC-22: Given another user's profile, when sending to it, then the save is refused.
- AC-23: Given LinkedIn rejects a post, then the panel shows Failed with the reason and sending again
  works.
- AC-24: Given LinkedIn does not answer, then the panel shows Check needed and nothing is resent.
- AC-25: Given two sends at the same moment, then LinkedIn receives one post.

## Open questions

| ID  | Question                                   | Answer or evidence                    | Status   |
| --- | ------------------------------------------ | ------------------------------------- | -------- |
| Q1  | Company page or personal profile?          | User: both                            | resolved |
| Q2  | Keep a copy in the site database?          | Yes; LinkedIn bars the API feed route | resolved |
| Q3  | Has Community Management been applied for? | —                                     | open     |

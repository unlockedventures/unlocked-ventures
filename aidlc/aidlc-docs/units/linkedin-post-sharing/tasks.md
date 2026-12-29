# Tasks: LinkedIn post sharing

Project: Unlocked Ventures

## Phase 1

| ID  | Task                                                                          | Status | Evidence or notes                      |
| --- | ----------------------------------------------------------------------------- | ------ | -------------------------------------- |
| T1  | Address parser and page defaults, `src/lib/linkedin.ts`                       | done   | `tests/int/linkedin-links.int.spec.ts` |
| T2  | `linkedin-posts` collection and `linkedin-page` global                        | done   | FR-1–FR-6                              |
| T3  | Register in config, permissions and admin menu (Dynamic Zone → LinkedIn)      | done   |                                        |
| T4  | Loader, site resource, `/linkedin` route, view and post list                  | done   | FR-7                                   |
| T5  | CSP `frame-src` and sitemap entry                                             | done   | FR-8                                   |
| T6  | Additive SQL, migration `20261221_120000_linkedin_posts`, `ensure-schema.mjs` | done   | Applied twice without error            |
| T7  | Generate types and import map                                                 | done   | Import map unchanged                   |
| T8  | Check acceptance criteria in API and browser                                  | done   | AC-1–AC-5; AC-6 not checked in browser |

## Phase 2

| ID  | Task                                                       | Status | Evidence or notes                                        |
| --- | ---------------------------------------------------------- | ------ | -------------------------------------------------------- |
| T21 | Accounts, OAuth connect and encrypted tokens               | done   | FR-20, FR-26                                             |
| T22 | Sending text, images and articles                          | done   | FR-22, FR-25                                             |
| T23 | Post to LinkedIn panel, statuses and resend                | done   | FR-21, FR-23                                             |
| T24 | Additive SQL, types and import map                         | done   |                                                          |
| T25 | Checks against a fake LinkedIn server                      | done   | AC-20–AC-25                                              |
| T26 | One real post                                              | done   | User sent one public image post; LinkedIn returned a URN |
| T27 | Pass the four variables through Deploy IONOS to the server | done   | `write-remote-env.sh` writes the four values when all are set. Production redirect is the HTTPS apex callback. Workflow change is local until committed. |

## Later phases

| ID  | Task                                               | Status  | Evidence or notes                       |
| --- | -------------------------------------------------- | ------- | --------------------------------------- |
| T30 | Phase 3: publish to the company page               | blocked | Needs Community Management API approval |
| T40 | Phase 4: video, document, poll and scheduled posts | todo    | After phases 2 and 3                    |

## Follow-up (2026-12-23)

| ID  | Task                                                                      | Status | Notes                                                                   |
| --- | ------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| T28 | Say that a `lnkd.in` short link does not work, in help text and its error | done   | Prettier passes; `tsc` shows 20 existing errors, none in LinkedIn files |

| T29 | Give every card on `/linkedin` the same 560px height, written and embedded | done | See below |
| T31 | View on LinkedIn link under embedded posts too | done | Prettier passes; `tsc` shows the same 20 errors, none in LinkedIn files. Not checked in a browser |

T29 check: the post list was rendered with mock posts and the project's Tailwind CSS, then
measured in Chromium at 375, 820 and 1440px. Every card was 560px high and filled its grid
column, with no horizontal scroll. The running Docker app is a production build and was not
rebuilt, so the change is not yet seen at localhost:3000. LinkedIn refuses its embed on a
`file://` page, so the embed was checked for size only. Read more was not clicked. ESLint could
not run: `@eslint/eslintrc` is not installed.

T28 was not checked in the browser. The short link is not resolved on the server: LinkedIn may refuse
server requests, and fetching an address the editor pastes needs an SSRF guard.

## Phase 2 check results (2026-12-21)

- Setup: throwaway PostgreSQL 16 with a copy of the local content (no users or messages), a fake
  LinkedIn server and placeholder credentials. The real LinkedIn was not contacted in these checks (see T26).
- API: AC-20 to AC-25 hold. Wrong or missing `state` saved nothing; another user's profile was
  refused, for a Super Admin too, and the save rolled back; five simultaneous sends reached the fake
  server once. WebP and SVG pictures arrived as JPEG. No REST or GraphQL answer held a token.
- Browser: Connect button, create with Save and post, status and saved address work, no console
  errors. Not checked in the browser: expiry warnings, Failed and Check needed.
- Integration tests: 215 passed, 3 failed (`frontend-error`, `not-found`, `site-layout`), the same 3
  as before this feature.
- `tsc --noEmit`: 20 errors, none in this feature. Prettier: clean for the new files. SQL applied
  twice without error.
- Not run: ESLint, a production build, `payload migrate`.

## Phase 1 check results (2026-12-21)

- Database: a throwaway PostgreSQL 16 container holding a copy of the local schema and content,
  without users, contact messages, preferences or locks. Removed afterwards. The existing local
  database was only read.
- API: valid text, image, article and embed posts saved; empty text, a non-LinkedIn address, a
  missing address, a `javascript:` article address and an empty image list were rejected (400).
  Anonymous create returned 403 and the anonymous list omitted the unpublished post.
- Browser (Chromium): newest first, a real public LinkedIn post rendered in its embed, Read more
  showed all six images, no horizontal overflow at 375px, admin form renders.
- Integration tests: 206 passed, 3 failed (`frontend-error`, `not-found`, `site-layout`). The same
  3 fail on an untouched copy of HEAD.
- `tsc --noEmit`: no errors in new files; 20 errors in existing files.
- Prettier: new files clean. `build-admin-sections.ts`, `use-site-queries.ts` and the sitemap route
  still report style issues and were not reformatted.
- Not run: ESLint, a production build, `payload migrate`.

## Handoff notes

### 2026-12-21 — Claude Code

- After deploy: grant **LinkedIn posts** and **LinkedIn page** to roles that need them, then add a
  **LinkedIn** item linking to `/linkedin` in Header menu.
- Phase 2 needs four `LINKEDIN_*` variables. Deploy IONOS now writes them from repository secrets
  when all four are set. The production redirect must be
  `https://unlockedventures.com/api/linkedin/callback` and must be listed on the LinkedIn app.
- The earlier local LinkedIn app belonged to a test company page. Confirm the production app Auth
  tab includes the apex callback before the next production deploy.
- The T27 workflow change must be committed and merged to `main` before a `prod-*` tag can carry
  the LinkedIn values onto the VPS.

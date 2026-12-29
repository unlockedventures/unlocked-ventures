# Plan: LinkedIn post sharing

Project: Unlocked Ventures

## Approach (Phase 1)

Follow the YouTube feature: a collection for the items, a global for page copy, a `get-*` loader
registered as a site resource, a route that prefetches it and a client view.

- Public site: `(site)/linkedin/page.tsx`, `views/linkedin-page-view.tsx`,
  `linkedin/post-list.tsx`, `get-linkedin-page.ts`, query keys, loaders and hook, sitemap.
- CMS and admin: `LinkedinPosts.ts`, `LinkedinPage.ts`, `payload.config.ts`, and an admin group
  **LinkedIn** in Dynamic Zone.
- Access: `resources.ts`; anonymous reads limited through the existing `custom.publicReadWhere`.
- Shared helper: `src/lib/linkedin.ts` holds the address parser and page defaults.
- Security headers: `src/middleware.ts` `frame-src` gains `https://www.linkedin.com`.
- Data: `scripts/ensure-linkedin-posts.sql`, migration `20261221_120000_linkedin_posts`.

## Approach (Phase 2)

- `src/linkedin/`: settings, token encryption, LinkedIn API client, text escaping, picture
  preparation, OAuth endpoints, and claim and delivery of a send.
- `linkedin-accounts` (one row per profile) and `linkedin-deliveries` (one row per attempt, no API
  access). A unique key `post:profile:attempt` stops double sends in the database.
- The panel submits the normal form with a virtual `share` field. A hook records the attempt in the
  same transaction as the save; the send runs after the response (`after` from `next/server`).
- Attempts still "sending" after ten minutes, such as after a restart, count as Check needed.
- LinkedIn version `202611`. LinkedIn retires versions after about a year; update it before then.
- Environment: `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI`,
  `LINKEDIN_TOKEN_KEY`. Without them the site works and Connect explains what is missing.
  Deploy IONOS writes the four values from repository secrets when all four are set. Production
  `LINKEDIN_REDIRECT_URI` is `https://unlockedventures.com/api/linkedin/callback`.

## Later phases

- Two LinkedIn apps: one for personal profiles, one for the company page, because the Community
  Management API must be requested on an app with no other products.
- Tokens encrypted at rest and never returned by an API. A profile can be posted to only by the
  user who connected it, enforced on the server.
- One delivery record per account with its own status, LinkedIn post ID and retry. A timeout is
  marked "check needed", not retried automatically, to avoid double posts.

## Content compatibility and rollout

SQL is `CREATE … IF NOT EXISTS`, one nullable `ADD COLUMN IF NOT EXISTS` and guarded constraints.
After deploy, editors grant the new permissions to roles and add **LinkedIn** to Header menu.
Rollback: reverting code leaves unused tables in place, which is harmless.

## Verification strategy

Generate types and import map, `tsc`, Prettier, a unit test for the parser, and a run against a
throwaway PostgreSQL (never the existing local database).

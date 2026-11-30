# Requirements: Admin dashboard completeness

Project: Unlocked Ventures

## Functional requirements

- FR-1: Dashboard overview lists counts for all intended collections the signed-in
  user can read, including `case-studies`, `success-badges`, `solutions`, and
  `roles`, in addition to the existing eight.
- FR-2: Card labels match collection plural labels used elsewhere in admin.
- FR-3: Grouped admin navigation sections under Overview are visible again
  (same structure as left nav builders).
- FR-4: Overview card hrefs use `config.routes.admin`, not a hard-coded `/admin`.
- FR-5: `trusted-logos` stays out of overview (remains hidden from nav).

## Content and compatibility

No Payload field, slug, or stored content changes. Endpoint path
`/api/dashboard/stats` unchanged.

## Authorization and data protection

Endpoint continues to authorize via session + `hasPermission(..., 'read')` and
`count` with `overrideAccess: false`. Denied collections are omitted, not zeroed.

## Quality requirements

- Preserve existing loading / error / retry UI for stats
- Keep existing dashboard CSS classes

## Acceptance criteria

- AC-1: Given a Super Admin, when opening Dashboard, then overview includes
  Success Stories, Badges, Solutions, and Roles (among others) with counts.
- AC-2: Given a user with only `media` read, when fetching stats, then response
  is `{ media: <n> }` only.
- AC-3: Given any editor with nav access, when opening Dashboard, then grouped
  content cards appear below Overview.
- AC-4: Deploy packaging files are untouched.

## Open questions

None.

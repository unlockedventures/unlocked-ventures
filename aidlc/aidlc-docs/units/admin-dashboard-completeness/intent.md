# Intent: Admin dashboard completeness

Project: Unlocked Ventures

- Status: done
- Ticket or issue: none
- Owner: user request

## Business goal

The Payload admin Dashboard overview omitted several content collections and used
labels that did not match CMS collection names. Editors also lost the grouped
navigation cards that previously mirrored the left nav. Restore those so the
dashboard matches the rest of the admin experience.

## Users and stakeholders

- Content editors and Super Admins using `/admin`

## Scope

- Included: overview stats for missing readable collections; CMS-aligned labels;
  restore commented admin navigation sections; admin-route-relative hrefs
- Excluded: deploy packaging (Docker/Compose/Actions); schema/migrations;
  `trusted-logos` (intentionally hidden from admin nav)

## Affected areas

- `src/components/admin/admin-home.tsx`
- `src/endpoints/dashboard-stats.ts`
- `src/hooks/queries/use-dashboard-stats.ts`
- `src/admin/dashboard-collections.ts` (shared slug list)

## Constraints

- Do not change Dockerfiles, compose, or `.github/` deploy paths
- Preserve RBAC: only include counts the user can read
- No Payload schema changes

## Success criteria

- Overview cards use collection plural labels and include Success Stories,
  Badges, Solutions, and Roles (when readable)
- Grouped content navigation cards render again under Overview
- Existing dashboard stats endpoint behavior for denied resources still omits them

## Risks and open questions

- Roles remain Super Admin–only; ordinary editors will not see that card

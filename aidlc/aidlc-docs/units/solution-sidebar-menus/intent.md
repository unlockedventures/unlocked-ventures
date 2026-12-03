# Intent: Solution sidebar menus

Project: Unlocked Ventures

- Status: active (implemented; awaiting manual verification)
- Owner: Ishtiak Ahmed (requester)

## Business goal

Solution pages lost their left sidebar on production after the Header menu parents were renamed
("Strategic Advisory" → "Advisory", "Digital Engineering" → "Engineering"): the page matched
parents by hardcoded label, found nothing and squeezed the article into the 300px sidebar column.
Make the sidebar editor-controlled and independent of label text, so editors can also add menus
such as Our Successes.

## Users and stakeholders

Content editors (Solutions admin group); visitors to `/solutions/*`.

## Scope

- Included: `solution-sidebar` global listing Header menu parents by stable row ID (ordered);
  server loader resolving IDs to sidebar sections with a fallback; single-column layout when no
  sidebar; RBAC resource; additive SQL and migration.
- Excluded: Header menu content, homepage menu sources, case-study ↔ solution href linkage.

## Affected areas

`src/globals/SolutionSidebar.ts`, `src/components/admin/menu-parent-select-field.tsx`,
`src/components/admin/home-menu-source-field.tsx` (export catalog hook),
`src/endpoints/home-menu-sources.ts`, `src/data/get-solution-sidebar.ts`,
`src/components/site/views/solution-page-view.tsx`, solution route, query keys/loaders/hooks,
`src/access/resources.ts`, `src/admin/editor-guide.ts`, `src/payload.config.ts`,
`scripts/ensure-solution-sidebar.sql`, `scripts/ensure-schema.mjs`, migrations.

## Constraints

Live CMS content must not change: read-only use of `navigation`, additive tables only, no seeds.
Stable navigation row IDs, never labels. Header "Published in header" does not affect the sidebar.

## Success criteria

- Renaming Header menu parents no longer removes the sidebar or breaks the layout.
- Editors choose and order sidebar menus in admin, including Our Successes.
- With nothing configured, the sidebar falls back to parents that link to `/solutions/*`.

## Risks and open questions

Fallback may include any parent with a `/solutions/*` link until the setting is saved.

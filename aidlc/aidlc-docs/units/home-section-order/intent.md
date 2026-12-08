# Intent: Homepage section order

Project: Unlocked Ventures

- Status: active (implemented; awaiting manual verification)

## Business goal

Editors can change the order of homepage sections and hide sections without a code change,
by dragging rows in the Payload admin.

## Users and stakeholders

Content editors (Homepage group in admin); site visitors see the configured order.

## Scope

- Included: new `home-sections` global with a drag-and-drop list of sections (reorder, show/hide);
  homepage renders in that order.
- Excluded: Hero stays pinned at the top; no new section types or per-section content changes.

## Affected areas

`src/globals/HomeSections.ts`, `src/lib/home-sections.ts`, `src/data/get-home-sections.ts`,
`src/components/site/views/home-page-view.tsx`, `src/app/(frontend)/(site)/page.tsx`,
query keys/loaders/hooks, RBAC resource list, admin ordering, additive SQL + migration.

## Constraints

Existing section globals and their content are untouched. Schema change is additive.
Empty/unsaved global must render the current default order.

## Success criteria

- Dragging rows in "Homepage section order" and saving changes the public homepage order.
- Unticking "Show" hides a section; a never-saved global keeps today's layout.

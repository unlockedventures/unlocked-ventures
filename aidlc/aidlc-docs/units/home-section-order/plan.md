# Plan: Homepage section order

## Approach

1. `src/lib/home-sections.ts`: section keys, labels, default order, `resolveHomeSectionOrder`.
2. `src/globals/HomeSections.ts`: array field with select + checkbox, defaultValue = default order,
   uniqueness validation, custom RowLabel component.
3. Loader `getHomeSections` + `home-sections` site resource (keys, loaders, hook, prefetch).
4. `HomePageView` renders sections from a key→renderer map in resolved order.
5. Register global, RBAC resource, admin slug order.
6. Additive SQL `scripts/ensure-home-sections.sql` + migration + ensure-schema list.
7. Regenerate payload types and import map.

## Verification

Type generation, import map generation, `tsc --noEmit`, eslint on changed files.
Manual browser check by the user (no automated tests requested for homepage work).

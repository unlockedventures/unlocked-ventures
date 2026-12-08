# Tasks: Homepage section order

- [x] Shared section definitions and resolver (`src/lib/home-sections.ts`)
- [x] HomeSections global + RowLabel (`src/globals/HomeSections.ts`, `src/components/admin/home-section-row-label.tsx`)
- [x] Loader, resource key, hook, prefetch (`src/data/get-home-sections.ts`, `src/lib/query/*`, `use-site-queries.ts`, homepage route)
- [x] Dynamic HomePageView (key → renderer map; `flushTop` from previous rendered section)
- [x] Register global, RBAC resource, admin order
- [x] Additive SQL `scripts/ensure-home-sections.sql` + migration `20261202_120000_home_sections` + ensure-schema list
- [x] Generate types + import map
- [x] Static checks
- [x] Admin save reflected in `/api/site/home-sections` (local Docker); visual page check by user

## Check results (2026-12-02)

- `pnpm generate:types`: OK (adds `HomeSection`).
- `pnpm generate:importmap`: OK (adds `HomeSectionRowLabel`).
- `tsc --noEmit`: no errors in changed/new files; existing errors remain in untouched files
  (seed `draft` typing, `pg` types in an older migration).
- `prettier --check`: new files clean; `home-page-view.tsx` formatted with `--write` (original was not Prettier-clean).
- ESLint: not run successfully — config fails to load (`@eslint/eslintrc` not installed).
- Not run: dev server, admin drag-and-drop, SQL against a real database, automated tests.

## Handoff notes

Existing non-super-admin roles need the new "Homepage section order" permission granted to edit it.

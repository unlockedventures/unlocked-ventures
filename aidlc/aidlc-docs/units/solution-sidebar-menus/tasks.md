# Tasks: Solution sidebar menus

Project: Unlocked Ventures

| ID  | Task | Status | Evidence or notes |
| --- | ---- | ------ | ----------------- |
| T1  | `solution-sidebar` global with ordered `menus[].source` (nav parent ID) | done | FR-1 |
| T2  | `MenuParentSelectField` admin dropdown reusing exported `useMenuCatalog` | done | FR-1, FR-5 |
| T3  | Catalog endpoint admits `solution-sidebar` readers | done | Server-side permission |
| T4  | `get-solution-sidebar.ts`: ID → sections, skip missing/duplicate, fallback to `/solutions/` parents | done | FR-2, FR-3, AC-1, AC-3 |
| T5  | Query key/loader/hook, route prefetch | done | |
| T6  | `solution-page-view.tsx`: label match removed, two columns only with sidebar | done | FR-4, AC-4 |
| T7  | RBAC resource, admin order, config registration | done | |
| T8  | `ensure-solution-sidebar.sql`, `ensure-schema.mjs`, migration `20261203_130000_solution_sidebar` | done | Additive |
| T9  | `pnpm generate:types`, `pnpm generate:importmap` | done | Import map adds `MenuParentSelectField` |
| T10 | Manual local verification (AC-1 … AC-4) | todo | User |

## Completion checks

- [x] Implemented with existing patterns (homepage menu-source catalog, site resource loaders).
- [x] Live content untouched: navigation read-only, additive tables, no seeds.
- [x] Server-side permission via `globalRBAC` and catalog endpoint check.
- [x] Additive SQL + migration.
- [x] Types and import map generated.
- [ ] Manual verification.

## Handoff notes

### 2026-12-03 — Claude Code

- Checks run: `pnpm exec tsc --noEmit` exits 1 with the same 20 pre-existing errors (seed/pipeline
  files); none in files changed here. Prettier clean on changed files. ESLint not run (local
  `@eslint/eslintrc` missing, seen earlier in this session).
- Not run: build, dev server, browser/admin checks, SQL against a database.
- Note: `importMap.js` diff also rewrites the `EpisodePodcastLabel` lines (generator output,
  same content).

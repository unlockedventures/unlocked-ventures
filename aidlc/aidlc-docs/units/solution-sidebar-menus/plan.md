# Plan: Solution sidebar menus

Project: Unlocked Ventures

## Approach

Store navigation parent row IDs in a new global and resolve them server-side in a site resource
loader (`solution-sidebar`), exposed through the existing `/api/site/[resource]` route and React
Query. The solution view consumes that resource instead of matching labels in `navigation`.

## Affected files and design

| Area | Change |
| ---- | ------ |
| Public site | `get-solution-sidebar.ts`; `solution-page-view.tsx` uses `useSolutionSidebar`, grid columns only with a sidebar; route prefetches the resource |
| CMS and admin | `globals/SolutionSidebar.ts`; `menu-parent-select-field.tsx` reusing `useMenuCatalog` (exported from `home-menu-source-field.tsx`); admin order |
| Server and access | `resources.ts` entry; `home-menu-sources.ts` admits `solution-sidebar` readers |
| Data | `ensure-solution-sidebar.sql`, `ensure-schema.mjs`, migration `20261203_130000_solution_sidebar` |

## Content compatibility and rollout

Additive tables only. After deploy the empty setting uses the fallback, which restores the sidebar
immediately; editors then pick menus. Code rollback leaves unused empty tables.

## Generated outputs

- `pnpm generate:types`: required.
- `pnpm generate:importmap`: required (new admin field component).

## Verification strategy

`tsc` (filtering pre-existing errors), Prettier on changed files, manual local check by the user:
rename parents, configure rows, remove a parent, empty setting.

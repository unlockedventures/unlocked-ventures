# Plan: Admin dashboard completeness

Project: Unlocked Ventures

## Approach

1. Add a shared `DASHBOARD_COLLECTION_SLUGS` module for endpoint + hook typing.
2. Extend the stats handler and client type with the four missing slugs.
3. Update `AdminHome` labels/icons/hrefs; restore the commented sections map.
4. Leave Docker/Compose/Actions and schema alone.

## Affected files

- `src/admin/dashboard-collections.ts` (new)
- `src/endpoints/dashboard-stats.ts`
- `src/hooks/queries/use-dashboard-stats.ts`
- `src/components/admin/admin-home.tsx`
- `aidlc/aidlc-docs/units/admin-dashboard-completeness/*`

## Rollout

Code-only; no migration or seed.

## Verification

- `pnpm exec tsc --noEmit` (or lint on touched files)
- Confirm no changes under Dockerfiles, `docker-compose*`, `.github/`
- Optional: existing `tests/int/rbac.int.spec.ts` dashboard cases still apply

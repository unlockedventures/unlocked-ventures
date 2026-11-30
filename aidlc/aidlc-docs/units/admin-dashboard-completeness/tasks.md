# Tasks: Admin dashboard completeness

Project: Unlocked Ventures

## Work

- [x] Draft intent / requirements / plan
- [x] Shared dashboard collection slug list
- [x] Extend stats endpoint + hook types
- [x] Fix AdminHome labels, hrefs, missing cards; restore nav sections
- [x] Confirm deploy packaging untouched; IDE lint clean

## Progress

Implementation complete on admin dashboard files only.

## Checks

- IDE lints on touched `src/` files: clean
- `tsc` / `pnpm`: not run (no local `node_modules` / `pnpm` on this machine)
- Deploy packaging (`Dockerfile*`, `docker-compose*`, `.github/`): no edits in this change
- Live `/admin` Dashboard UI: not opened in browser

## Handoff

No deploy packaging or schema changes. Normal app release; no VPS special steps.
`README.DOCKER.md` was already dirty before this work and was not modified for it.

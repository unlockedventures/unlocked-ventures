# Tasks: Deploy edge health probe — brand markers

## Work

- [x] Inspect `prod-2026.11.19` failure logs (edge 200 + “brand string missing”)
- [x] Broaden brand markers + identity encoding in `remote-compose-up.sh`
- [x] Simulate probe against live HTML (full / no-literal / empty / junk)
- [x] `bash -n` script
- [x] Update automation NEXT-DEPLOY / AI context notes
- [x] Land on `origin/main` (`c3d374c` pushed) so the next tag deploy uses the fix
- [x] Next authorized `prod-*` tag: `prod-2026.11.20` — Deploy IONOS **success**

## Checks run

- Live HTML simulation: PASS_full, PASS_without_literal, FAIL_empty, FAIL_junk
- `bash -n .github/scripts/remote-compose-up.sh`
- Tag push: `prod-2026.11.20` → Deploy IONOS

## Handoff

Do not wipe Postgres/media on the next tag. Content already refreshed 2026-11-30.

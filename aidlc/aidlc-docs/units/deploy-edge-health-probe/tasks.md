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

## 2026-12-07

- [x] Move the probe to `site-health.sh` (file grep, gzip decode, short-error veto)
- [x] Stop piping SEO smoke bodies into grep
- [x] Add `test-site-health.sh` and run it from Deploy IONOS before SSH
- [x] Run the same proof on pull requests and on `main`
- [x] Give the post-cutover `:3000` check the same 90 tries as the candidate

## Checks run

- `bash .github/scripts/test-site-health.sh` — large homepage 100/100, probe lock passed
- `bash -n` on `site-health.sh`, `test-site-health.sh`, `remote-compose-up.sh`, and the remote script body

## Handoff

The probe lock is local until it is on `main` and a new `prod-*` tag is deployed.
Do not wipe Postgres/media. `prod-2026.12.4` rolled back; the previous app is what is live.

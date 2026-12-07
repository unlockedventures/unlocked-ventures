# Requirements: Deploy edge health probe — brand markers

## Behavior

1. App health (`http://127.0.0.1:3000|3001/`) and nginx edge health must accept a
   200 homepage that shows Unlocked Ventures via any of:
   - literal `Unlocked Ventures`
   - case-insensitive title / aria-label / spaced brand text
   - `/brand/unlocked-ventures-wordmark` or `/brand/brand-logo`
2. Health curls must request `Accept-Encoding: identity` so greps never run on gzip.
3. A short Postgres/`Failed query` document must fail health, including one that
   only mentions a logo path. A full homepage that contains that string inside
   later page text must still pass.
4. Empty or generic HTML without brand markers must fail health.
5. The probe must pass every time for a homepage larger than the kernel pipe
   buffer, including a gzipped copy. Piping a body into grep is forbidden in
   the deploy probe scripts.
6. Deploy IONOS must run that proof before it contacts the VPS. The same proof
   runs on pull requests and on `main`.

## Acceptance criteria

- [x] Shared `body_looks_like_site` used by edge and direct app waits
- [x] Simulated live HTML passes; stripped-literal still passes via wordmark
- [x] Empty / junk HTML fails
- [x] `bash -n` clean on `remote-compose-up.sh`
- [x] Large homepage passes 100/100 under `set -o pipefail`
- [x] Gzipped homepage passes; short database-error page fails
- [x] Deploy scripts contain no pipe into grep
- [x] Deploy IONOS runs the proof before SSH; pull requests and `main` run it too

## Constraints

- Do not treat bare HTTP 200 as healthy
- Do not wipe VPS data as part of this change

## Open questions

None — failure mode confirmed from `prod-2026.11.19` Actions logs.

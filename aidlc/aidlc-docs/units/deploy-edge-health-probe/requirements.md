# Requirements: Deploy edge health probe — brand markers

## Behavior

1. App health (`http://127.0.0.1:3000|3001/`) and nginx edge health must accept a
   200 homepage that shows Unlocked Ventures via any of:
   - literal `Unlocked Ventures`
   - case-insensitive title / aria-label / spaced brand text
   - `/brand/unlocked-ventures-wordmark` or `/brand/brand-logo`
2. Health curls must request `Accept-Encoding: identity` so greps never run on gzip.
3. Bodies that look like Postgres/`Failed query` errors must fail health.
4. Empty or generic HTML without brand markers must fail health.

## Acceptance criteria

- [x] Shared `body_looks_like_site` used by edge and direct app waits
- [x] Simulated live HTML passes; stripped-literal still passes via wordmark
- [x] Empty / junk HTML fails
- [x] `bash -n` clean on `remote-compose-up.sh`

## Constraints

- Do not treat bare HTTP 200 as healthy
- Do not wipe VPS data as part of this change

## Open questions

None — failure mode confirmed from `prod-2026.11.19` Actions logs.

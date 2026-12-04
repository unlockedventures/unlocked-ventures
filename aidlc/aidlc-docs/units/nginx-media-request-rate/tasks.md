# Tasks: Nginx media request rate

Project: Unlocked Ventures

| ID  | Task | Status | Owner, if known | Evidence or notes |
| --- | ---- | ------ | --------------- | ----------------- |
| T1  | Serve flat `/api/media/file/<filename>` from disk at 10000r/s and cache the Node fallback | done | | `.github/scripts/ensure-nginx-zero-downtime.sh` |
| T2  | Re-grant the nginx user read on the mode-700 media directory after chmod | done | | `.github/scripts/prepare-data-dirs.sh` |
| T3  | Syntax-check the scripts and fixture the site edit | done | | `bash -n` passed; Python fixture idempotent. `nginx -t` not run (nginx not installed here). VPS reload not run. |

## Completion checks

- [x] Requested behavior implemented with existing framework and brand patterns.
- [x] Persisted editor content, slugs, routes and relationships preserved.
- [x] Server-side authorization enforced for affected operations.
- [x] Additive migration/compatibility SQL and rollout notes provided if schema changes require them. Not applicable: no schema change.
- [x] Required Payload types/admin import map generated using documented commands. Not applicable: no schema or import-map change.
- [x] Appropriate static checks, meaningful tests or manual checks completed as permitted by the task.
- [x] Relevant documentation updated and remaining limitations recorded.

No push, merge, or deployment is implied by completion.

## Handoff notes, when needed

### 2026-12-04

- Completed: disk alias at 10000r/s, HTTP/2, SVG gzip, hero preload, lazy below-fold images, and three retries for a failed media image
- Next: user-authorized `prod-*` deploy so the VPS reloads nginx
- Constraints: production still 503s image bursts until that deploy. This machine has no nginx binary, so `nginx -t` was not run
- Files touched: `.github/scripts/ensure-nginx-zero-downtime.sh`, `.github/scripts/prepare-data-dirs.sh`, this unit
- Checks run: `bash -n` on both scripts and the hardener; Python fixture (old prefix location replaced, second run identical, admin and general limits kept, unsafe media path rejected)

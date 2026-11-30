# Plan: Deploy edge health probe — brand markers

## Approach

Add `body_looks_like_site` in `remote-compose-up.sh` and use it from
`wait_edge_http_ok` and `wait_http_ok`. Keep nginx flip / rollback flow unchanged.

## Affected files

- `.github/scripts/remote-compose-up.sh`
- `aidlc/aidlc-docs/units/deploy-edge-health-probe/*`
- gitignored `automation/NEXT-DEPLOY.md` / AI context (operator notes)

## Rollout

1. Land fix on `main` (push; not a deploy by itself).
2. Next authorized `prod-yyyy.MM.n` tag picks up the fixed probe.

## Verification

- `bash -n` on the script
- Local simulation of `body_looks_like_site` against live homepage HTML
- Confirm Deploy IONOS workflow still tag-gated; secrets unchanged

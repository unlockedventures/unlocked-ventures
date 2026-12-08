# Plan: Deploy edge health probe — brand markers

## Approach

`body_looks_like_site` lives in `.github/scripts/site-health.sh` and greps a
file. `remote-compose-up.sh` sources it. Responses are never piped into grep.
`.github/scripts/test-site-health.sh` runs on pull requests, on `main`, and in
Deploy IONOS before any SSH to the VPS.

## Affected files

- `.github/scripts/site-health.sh`
- `.github/scripts/test-site-health.sh`
- `.github/scripts/remote-compose-up.sh`
- `.github/workflows/site-health-probe.yml`
- `.github/workflows/deploy-ionos.yml`
- `aidlc/aidlc-docs/units/deploy-edge-health-probe/*`
- gitignored `automation/NEXT-DEPLOY.md` / AI context (operator notes)

## Rollout

1. Land fix on `main` (push; not a deploy by itself).
2. Next authorized `prod-yyyy.MM.n` tag picks up the fixed probe.

## Verification

- `bash -n` on the script
- Local simulation of `body_looks_like_site` against live homepage HTML
- Confirm Deploy IONOS workflow still tag-gated; secrets unchanged

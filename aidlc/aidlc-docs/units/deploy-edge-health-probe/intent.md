# Intent: Deploy edge health probe — brand markers

Project: Unlocked Ventures

- Status: done
- Ticket or issue: none (follow-up to `prod-2026.11.19` false unhealthy)
- Owner: user request

## Business goal

Stop false-failed zero-downtime cutovers when the homepage is healthy but the
edge health check looks for one brittle literal brand phrase.

## Users and stakeholders

- Operators shipping `prod-*` tags via Deploy IONOS
- Public visitors (must keep real unhealthy cutovers from flipping)

## Scope

- Included: broaden `.github/scripts/remote-compose-up.sh` homepage health
  markers; force identity encoding on health curls
- Excluded: changing nginx flip logic, wiping CMS data, shipping a tag in this
  change (tag remains user-authorized)

## Affected areas

- `.github/scripts/remote-compose-up.sh` (`wait_edge_http_ok`, `wait_http_ok`)

## Constraints

- Must not weaken the check into a bare HTTP 200
- Keep Postgres/media reuse on success prune
- Packaging stays in `.github/` (deploy packaging boundary)

## Success criteria

- Healthy homepage with wordmark/`<title>`/aria-label passes edge + app probes
- Postgres error pages still fail the probe
- `prod-2026.11.19`-style false negative no longer blocks cutover

# Audit: Deploy edge health probe — brand markers

## 2026-11-30

- Decision: `prod-2026.11.19` failed after nginx flip to `:3001` with HTTP 200 but
  exact `grep -F 'Unlocked Ventures'` miss; candidate `:3001` direct check had
  passed. Homepage brand often appears as wordmark/`<title>`/aria-label.
- Change: `body_looks_like_site` + `Accept-Encoding: identity` on health curls in
  `.github/scripts/remote-compose-up.sh`.
- Verification: bash -n; live HTML simulation (literal, wordmark-only, empty, junk).
- Handoff: landed on `main`; tag `prod-2026.11.20` Deploy IONOS **success**
  (run 46418633378).

## 2026-12-07

- `prod-2026.12.4` (run 47816511713) rolled back. App image restored. Failure text
  was `production app health check failed on :3000 after cutover`. Edge tries 1–23
  were HTTP 200 bodies of 115573 and 117215 bytes, the same size as the live
  homepage, which contains `Unlocked Ventures` and the wordmark.
- Cause: `body_looks_like_site` piped that HTML into `grep -q` while the script
  has `pipefail`. Grep exits at the first match, `printf` gets SIGPIPE, and the
  pipeline status is 141. A local replay of the live 115573-byte homepage failed
  33 of 40 times that way, and passed 40 of 40 when grep read the file directly.
- Change: health checks grep the curl output file with `grep -a`. They no longer
  pipe the body through `grep -q`.
- Verification: `bash -n` on `remote-compose-up.sh`. File probe on the saved live
  homepage: 40/40 pass. Empty file rejected. A `Failed query:` body rejected. A
  wordmark-only body accepted.
- Not verified: a new Deploy IONOS run. The fix is local until it is committed
  and tagged. Live site after rollback answered HTTP/2 200 with the brand phrase.
- Follow-up the same day: probe moved to `.github/scripts/site-health.sh`.
  It greps a file, decodes gzip, and rejects only a short database-error
  document. SEO smoke uses the same file helpers. `test-site-health.sh`
  requires 100/100 passes on a page larger than the pipe buffer and rejects
  any `| grep` in the two deploy scripts. Deploy IONOS runs that proof in
  the validate job and again before SSH. Pull requests and `main` run it via
  `.github/workflows/site-health-probe.yml`. Post-cutover `:3000` wait is 90
  tries, matching the candidate.
- Verification: `bash .github/scripts/test-site-health.sh` printed
  `large homepage 100/100` and `probe lock passed`. `bash -n` passed for
  `site-health.sh`, `test-site-health.sh`, `remote-compose-up.sh`, and the
  remote script body. A Deploy IONOS run of this revision has not happened.

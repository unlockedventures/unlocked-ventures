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

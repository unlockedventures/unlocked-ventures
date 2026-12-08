#!/usr/bin/env bash
# Regression lock for the Deploy IONOS homepage probe.
# Fails unless a healthy page larger than the pipe buffer passes every time
# under `set -o pipefail`, and unless the deploy scripts never pipe into grep.
set -euo pipefail

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

# shellcheck source=site-health.sh
source ./.github/scripts/site-health.sh

fail() {
  echo "site-health: $*" >&2
  exit 1
}

expect_pass() {
  local file="$1"
  local label="$2"
  if ! body_looks_like_site "$file"; then
    fail "${label} was rejected (${SITE_HEALTH_REASON})"
  fi
}

expect_fail() {
  local file="$1"
  local label="$2"
  if body_looks_like_site "$file"; then
    fail "${label} was accepted"
  fi
}

if grep -nE '\|[[:space:]]*grep' \
  .github/scripts/remote-compose-up.sh \
  .github/scripts/site-health.sh; then
  fail "pipe into grep is forbidden in the deploy probe (pipefail + grep -q returns SIGPIPE 141)"
fi

if grep -q '^body_looks_like_site()' .github/scripts/remote-compose-up.sh; then
  fail "body_looks_like_site must be defined only in site-health.sh"
fi

if ! grep -q 'source ./\.github/scripts/site-health\.sh' .github/scripts/remote-compose-up.sh; then
  fail "remote-compose-up.sh must source site-health.sh"
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# Larger than a 64KB pipe buffer, brand text near the start, UTF-8 later.
{
  printf '%s' '<!DOCTYPE html><html><head><title>Unlocked Ventures</title></head><body>'
  printf '%s' '<img src="/brand/unlocked-ventures-wordmark.svg" alt="">'
  head -c 180000 /dev/zero | tr '\0' 'x'
  printf '%s' $'\xe2\x80\x99</body></html>'
} >"$work/home.html"

{
  printf '%s' '<!DOCTYPE html><title>Unlocked Ventures</title><main>'
  head -c 100000 /dev/zero | tr '\0' 'y'
  printf '%s' 'Failed query: select 1 from site</main>'
} >"$work/home-with-bundle-error-text.html"

printf '%s' '<html>Failed query: relation "site" does not exist<img src="/brand/brand-logo.svg"></html>' \
  >"$work/short-error.html"

printf '%s' '<html><p>nothing branded here</p></html>' >"$work/junk.html"
: >"$work/empty.html"
printf '%s' '<html><img src="/brand/brand-logo.svg"></html>' >"$work/wordmark.html"
gzip -c -- "$work/home.html" >"$work/home.html.gz"

pass=0
for _ in $(seq 1 100); do
  expect_pass "$work/home.html" "large homepage"
  pass=$((pass + 1))
done
echo "site-health: large homepage ${pass}/100"

expect_pass "$work/home-with-bundle-error-text.html" "large page with buried Failed query text"
expect_fail "$work/short-error.html" "short database error page"
expect_fail "$work/junk.html" "page without brand markers"
expect_fail "$work/empty.html" "empty body"
expect_pass "$work/wordmark.html" "wordmark-only page"
expect_pass "$work/home.html.gz" "gzipped homepage"

if [[ "$SITE_HEALTH_REASON" != "ok" ]]; then
  fail "gzipped homepage reason was ${SITE_HEALTH_REASON}"
fi

echo "site-health: probe lock passed"

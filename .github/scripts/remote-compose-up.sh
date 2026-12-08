#!/usr/bin/env bash
# Zero-downtime VPS deploy (GitHub Actions → SSH).
#
# Ordered phases (must stay in this order):
#   1) Ensure Docker network unlocked-venture
#   2) Ensure on-disk mounts (Postgres + media + whisper caches)
#   3) Confirm predeploy backup of running app (from remote-snapshot.sh)
#   4) Build while live serves → health-check candidate :3001 → nginx flip to
#      :3001 → recreate app :3000 → nginx flip back to :3000 → drop candidate
#   5) Success → prune unused containers/images/build cache + deploy temps;
#                keep UV_DATA_DIR / UV_MEDIA_DIR and a fresh .deploy-rollback
#      Failure → restore previous containers from .deploy-rollback, point nginx
#                at :3000, verify they are up, then exit non-zero (Actions fails)
#
# Operator/AI docs: gitignored automation/README.DOCKER.md + automation/AGENTS.md
set -euo pipefail

: "${IONOS_HOST:?}"
: "${IONOS_SSH_USER:?}"
: "${IONOS_APP_PATH:?}"

# shellcheck source=ionos-ssh.sh
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/ionos-ssh.sh"

remote="${IONOS_SSH_USER}@${IONOS_HOST}"
release_tag="${DEPLOY_TAG:-${GITHUB_REF_NAME:-unknown}}"

ionos_ssh "$remote" \
  "export APP_PATH=$(printf '%q' "$IONOS_APP_PATH"); export RELEASE_TAG=$(printf '%q' "$release_tag"); bash -s" <<'REMOTE'
set -euo pipefail
cd "$APP_PATH"
# shellcheck source=site-health.sh
source ./.github/scripts/site-health.sh

command -v docker >/dev/null
docker compose version >/dev/null
command -v curl >/dev/null

rollback=".deploy-rollback"
had_previous=0
rolling_back=0
STACK_NETWORK=unlocked-venture

cleanup_candidate() {
  docker rm -f app-candidate >/dev/null 2>&1 || true
  docker compose -p uv-candidate -f docker-compose.candidate.yml down --remove-orphans >/dev/null 2>&1 || true
}

ensure_nginx_zdt() {
  bash ./.github/scripts/ensure-nginx-zero-downtime.sh
}

switch_nginx_upstream() {
  local port="$1"
  bash ./.github/scripts/nginx-uv-upstream-switch.sh "$port"
}

point_nginx_at_production() {
  # Best-effort during rollback — still restore containers even if nginx flip fails.
  bash ./.github/scripts/nginx-uv-upstream-switch.sh 3000 >/dev/null 2>&1 || true
}

# Hit the public edge (nginx → current upstream), not the Docker port directly.
wait_edge_http_ok() {
  local tries="${1:-60}"
  local i code
  for ((i = 1; i <= tries; i++)); do
    # Use --resolve so SNI + Host match the apex cert/vhost (bare https://127.0.0.1/ is brittle).
    # Force identity encoding so brand greps never run against a gzip byte stream.
    code="$(curl -ksS --max-time 10 -o /tmp/uv-edge-body -w '%{http_code}' \
      --resolve unlockedventures.com:443:127.0.0.1 \
      -H 'Host: unlockedventures.com' \
      -H 'Accept-Encoding: identity' \
      https://unlockedventures.com/ 2>/dev/null || echo 000)"
    if [[ "$code" == "200" ]]; then
      if body_looks_like_site /tmp/uv-edge-body; then
        echo "healthy: nginx edge → site brand markers (try ${i})"
        rm -f /tmp/uv-edge-body /tmp/uv-edge-body-http
        return 0
      fi
      echo "edge try ${i}: HTTP 200 but not the site ($(wc -c </tmp/uv-edge-body | tr -d '[:space:]') bytes, ${SITE_HEALTH_REASON:-unknown})"
    else
      echo "edge try ${i}: HTTPS code=${code}"
    fi
    # HTTP fallback (follows no redirect — only useful if the vhost serves HTTP content).
    if curl -fsS --max-time 8 -o /tmp/uv-edge-body-http \
      -H 'Host: unlockedventures.com' \
      -H 'Accept-Encoding: identity' \
      http://127.0.0.1/ 2>/dev/null \
      && body_looks_like_site /tmp/uv-edge-body-http; then
      echo "healthy: nginx edge (http) → site brand markers (try ${i})"
      rm -f /tmp/uv-edge-body /tmp/uv-edge-body-http
      return 0
    fi
    sleep 1
  done
  echo "edge health last body (first 400 bytes):" >&2
  head -c 400 /tmp/uv-edge-body >&2 || true
  echo >&2
  rm -f /tmp/uv-edge-body /tmp/uv-edge-body-http
  return 1
}

# --- Phase 1: network -------------------------------------------------------
ensure_stack_network() {
  echo "phase 1: ensure Docker network ${STACK_NETWORK}"
  docker network create "$STACK_NETWORK" >/dev/null 2>&1 || true
  local c
  for c in app db whisper kokoro; do
    if docker inspect "$c" >/dev/null 2>&1; then
      docker network connect "$STACK_NETWORK" "$c" >/dev/null 2>&1 || true
    fi
  done
  if ! docker network inspect "$STACK_NETWORK" >/dev/null 2>&1; then
    echo "::error::Failed to create or inspect Docker network ${STACK_NETWORK}" >&2
    return 1
  fi
  echo "stack network ready: ${STACK_NETWORK}"
}

# --- Phase 2: on-disk mounts -------------------------------------------------
prepare_disk_mounts() {
  echo "phase 2: prepare on-disk Postgres + media mounts"
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
  export UV_DATA_DIR="${UV_DATA_DIR:-./data}"
  export UV_MEDIA_DIR="${UV_MEDIA_DIR:-./media}"
  bash .github/scripts/prepare-data-dirs.sh
  echo "disk mounts: UV_DATA_DIR=${UV_DATA_DIR} UV_MEDIA_DIR=${UV_MEDIA_DIR}"
}

# --- Phase 3: backup of existing running app --------------------------------
ensure_predeploy_backup() {
  echo "phase 3: confirm backup of existing running app"
  mkdir -p "${rollback}/images"
  local name img_id img_ref had=0
  for name in app db kokoro whisper; do
    if ! docker inspect "$name" >/dev/null 2>&1; then
      continue
    fi
    had=1
    img_id="$(docker inspect -f '{{.Image}}' "$name")"
    img_ref="$(docker inspect -f '{{.Config.Image}}' "$name")"
    docker tag "$img_id" "uv-rollback-${name}:predeploy"
    printf '%s\n' "$img_id" >"${rollback}/images/${name}.id"
    printf '%s\n' "$img_ref" >"${rollback}/images/${name}.ref"
    echo "backup: uv-rollback-${name}:predeploy <- ${img_ref}"
  done
  if [[ -d .git ]]; then
    git rev-parse HEAD >"${rollback}/git-sha"
  fi
  if [[ -f .env ]]; then
    cp -a .env "${rollback}/env.bak"
    chmod 600 "${rollback}/env.bak" || true
  fi
  printf '%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >"${rollback}/created_at"
  if [[ "$had" -eq 0 ]]; then
    echo "backup: no running stack yet (first deploy)"
  else
    echo "backup ready under ${rollback}/"
  fi
}

# Production never schema-pushes; a dump (or prior volume) must already have CMS tables.
require_cms_schema() {
  local reg
  reg="$(
    docker compose exec -T db sh -ec \
      'psql --username="$POSTGRES_USER" --dbname="$POSTGRES_DB" --tuples-only --no-align --command "select to_regclass('\''public.site'\'')"' \
      2>/dev/null || true
  )"
  reg="$(printf '%s' "$reg" | tr -d '[:space:]')"
  if [[ "$reg" != "site" ]]; then
    echo "::error::Postgres has no CMS schema (public.site missing). Restore a dump into UV_DATA_DIR/UV_MEDIA_DIR (see automation/README.DOCKER.md), then redeploy." >&2
    return 1
  fi
  echo "cms schema ok (public.site present)"
}

wait_http_ok() {
  local url="$1"
  local tries="${2:-90}"
  local i body_file
  body_file="$(mktemp)"
  for ((i = 1; i <= tries; i++)); do
    if curl -fsS --max-time 8 -H 'Accept-Encoding: identity' -o "$body_file" "$url" 2>/dev/null \
      && body_looks_like_site "$body_file"; then
      echo "healthy: ${url} (try ${i})"
      rm -f "$body_file"
      return 0
    fi
    if [[ -s "$body_file" ]]; then
      echo "app try ${i}: HTTP response is not the site ($(wc -c <"$body_file" | tr -d '[:space:]') bytes, ${SITE_HEALTH_REASON:-unknown}) — ${url}"
    else
      echo "app try ${i}: no response — ${url}"
    fi
    sleep 2
  done
  rm -f "$body_file"
  return 1
}

containers_running() {
  local name
  for name in app db kokoro whisper; do
    if [[ "$(docker inspect -f '{{.State.Running}}' "$name" 2>/dev/null || echo false)" != true ]]; then
      return 1
    fi
  done
  return 0
}

restore_previous_tree() {
  if [[ -f "${rollback}/git-sha" ]] && [[ -d .git ]]; then
    git checkout -f "$(cat "${rollback}/git-sha")" >/dev/null 2>&1 || true
  fi
  if [[ -f "${rollback}/env.bak" ]]; then
    cp -a "${rollback}/env.bak" .env
    chmod 600 .env || true
  fi
}

restore_previous_images() {
  local name img_ref
  for name in app db kokoro whisper; do
    if [[ ! -f "${rollback}/images/${name}.ref" ]]; then
      continue
    fi
    img_ref="$(cat "${rollback}/images/${name}.ref")"
    if docker image inspect "uv-rollback-${name}:predeploy" >/dev/null 2>&1; then
      docker tag "uv-rollback-${name}:predeploy" "$img_ref"
      echo "rollback: restored image tag ${img_ref}"
    fi
  done
}

# Always bring the previous stack back up when we had one, then fail the job.
rollback_stack() {
  local reason="$1"
  if [[ "$rolling_back" -eq 1 ]]; then
    echo "::error::Deploy failed (${RELEASE_TAG}): ${reason}. Rollback already in progress." >&2
    return 1
  fi
  rolling_back=1

  echo "deploy failed — restoring previous app..." >&2
  echo "failure reason: ${reason}" >&2

  # Point edge at :3000 before removing candidate so traffic never hits a dead upstream.
  point_nginx_at_production
  cleanup_candidate

  # First deploy with nothing to restore: stop broken leftovers and exit.
  if [[ "$had_previous" -eq 0 ]] || [[ ! -f "${rollback}/images/app.ref" ]]; then
    restore_previous_tree
    echo "::error::Deploy failed (${RELEASE_TAG}): ${reason}. No prior stack to restore." >&2
    docker compose ps >&2 || true
    return 1
  fi

  restore_previous_tree
  restore_previous_images
  ensure_stack_network || true

  set +e
  docker compose up -d --no-build --remove-orphans
  local up_rc=$?
  set -e
  if [[ "$up_rc" -ne 0 ]]; then
    echo "::error::Deploy failed (${RELEASE_TAG}): ${reason}. Rollback compose up also failed (exit ${up_rc})." >&2
    docker compose ps >&2 || true
    return 1
  fi

  if ! containers_running; then
    local name
    for name in app db kokoro whisper; do
      if [[ "$(docker inspect -f '{{.State.Running}}' "$name" 2>/dev/null || echo false)" != true ]]; then
        echo "::error::Deploy failed (${RELEASE_TAG}): ${reason}. Rollback left ${name} down." >&2
        docker logs --tail 80 "$name" >&2 || true
      fi
    done
    return 1
  fi

  set +e
  wait_http_ok "http://127.0.0.1:3000/" 45
  local health_rc=$?
  set -e
  if [[ "$health_rc" -ne 0 ]]; then
    echo "::error::Deploy failed (${RELEASE_TAG}): ${reason}. Previous containers are up but :3000 health check failed." >&2
    docker logs --tail 100 app >&2 || true
    docker compose ps >&2 || true
    return 1
  fi

  echo "::error::Deploy failed (${RELEASE_TAG}): ${reason}. Previous containers restored and running; exiting." >&2
  docker compose ps >&2 || true
  return 1
}

fail_deploy() {
  local reason="$1"
  rollback_stack "$reason" || true
  exit 1
}

# --- Phase 5 success: prune unused Docker + deploy temps; keep disk data ----
cleanup_after_success() {
  echo "phase 5: success — prune unused Docker resources and deploy temps (keep disk data)"
  cleanup_candidate
  point_nginx_at_production

  # Image IDs from the generation we backed up at phase 3 (previous app).
  local -a old_ids=()
  local name id
  for name in app db kokoro whisper; do
    if [[ -f "${rollback}/images/${name}.id" ]]; then
      old_ids+=("$(cat "${rollback}/images/${name}.id")")
    fi
  done

  # Refresh predeploy tags to the NEW running generation (backup for next deploy).
  mkdir -p "${rollback}/images"
  for name in app db kokoro whisper; do
    id="$(docker inspect -f '{{.Image}}' "$name")"
    docker tag "$id" "uv-rollback-${name}:predeploy"
    printf '%s\n' "$id" >"${rollback}/images/${name}.id"
    printf '%s\n' "$(docker inspect -f '{{.Config.Image}}' "$name")" >"${rollback}/images/${name}.ref"
  done
  if [[ -d .git ]]; then
    git rev-parse HEAD >"${rollback}/git-sha"
  fi
  if [[ -f .env ]]; then
    cp -a .env "${rollback}/env.bak"
    chmod 600 "${rollback}/env.bak" || true
  fi
  printf '%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >"${rollback}/created_at"

  # Drop stopped leftovers.
  docker container prune -f >/dev/null 2>&1 || true

  # Remove previous generation image IDs when nothing references them anymore.
  for id in "${old_ids[@]+"${old_ids[@]}"}"; do
    [[ -n "$id" ]] || continue
    docker rmi "$id" >/dev/null 2>&1 || true
  done

  # All unused images (running stack + uv-rollback:* tags on current IDs keep those).
  docker image prune -af >/dev/null 2>&1 || true

  # Unused networks only (in-use unlocked-venture is kept).
  docker network prune -f >/dev/null 2>&1 || true

  # Anonymous/unused volumes only — never UV_DATA_DIR / UV_MEDIA_DIR bind mounts.
  docker volume prune -f >/dev/null 2>&1 || true

  # Build cache from compose build --pull.
  docker builder prune -af >/dev/null 2>&1 || true

  # Deploy / build temp files under the app tree (never touch data/media dirs).
  rm -rf -- .deploy-tmp ./tmp 2>/dev/null || true
  find . -maxdepth 2 -type f \( \
      -name '*.tmp' \
      -o -name '*.temp' \
      -o -name '*~' \
      -o -name '*.swp' \
      -o -name 'docker-compose*.yml.bak' \
    \) ! -path './.deploy-rollback/*' -delete 2>/dev/null || true

  # Leftover candidate compose project artifacts (containers already removed).
  docker compose -p uv-candidate -f docker-compose.candidate.yml down \
    --rmi local --remove-orphans >/dev/null 2>&1 || true

  echo "cleanup done (unused containers/images/networks/volumes/build-cache/temps removed; UV_DATA_DIR / UV_MEDIA_DIR kept)"
}

# =============================================================================
# Main
# =============================================================================
if docker inspect app >/dev/null 2>&1; then
  had_previous=1
fi

trap 'rc=$?; if [[ "$rc" -ne 0 && "$rolling_back" -eq 0 ]]; then rollback_stack "unexpected failure (exit ${rc})" || true; fi; exit "$rc"' EXIT

ensure_stack_network
prepare_disk_mounts
ensure_predeploy_backup

echo "phase 4: build + zero-downtime cutover (release ${RELEASE_TAG})"
# Always rebuild the app image without cache so NEXT_PUBLIC_* / SEO code cannot stick
# from a prior loopback bake. Supporting images may still use layer cache.
set +e
docker compose build --pull --no-cache app
app_build_rc=$?
set -e
if [[ "$app_build_rc" -ne 0 ]]; then
  fail_deploy "docker compose build --no-cache app failed (exit ${app_build_rc})"
fi
# Rebuild supporting images only — do not rebuild `app` again (avoids reclaiming a stale cached app layer).
set +e
docker compose build --pull whisper kokoro
build_rc=$?
set -e
if [[ "$build_rc" -ne 0 ]]; then
  fail_deploy "docker compose build (whisper/kokoro) failed (exit ${build_rc})"
fi

if [[ "$had_previous" -eq 0 ]]; then
  echo "first deploy: no previous app — compose up"
  set +e
  docker compose up -d --remove-orphans
  up_rc=$?
  set -e
  if [[ "$up_rc" -ne 0 ]]; then
    fail_deploy "first deploy compose up failed (exit ${up_rc})"
  fi

  set +e
  require_cms_schema
  schema_rc=$?
  set -e
  if [[ "$schema_rc" -ne 0 ]]; then
    fail_deploy "first deploy: CMS schema missing (import a database dump before serving)"
  fi

  set +e
  wait_http_ok "http://127.0.0.1:3000/" 90
  prod_rc=$?
  set -e
  if [[ "$prod_rc" -ne 0 ]]; then
    docker logs --tail 100 app >&2 || true
    fail_deploy "first deploy: production app health check failed on :3000"
  fi

  set +e
  ensure_nginx_zdt
  zdt_rc=$?
  set -e
  if [[ "$zdt_rc" -ne 0 ]]; then
    fail_deploy "first deploy: failed to wire nginx for zero-downtime future cutovers"
  fi
else
  # Wire nginx snippet include before cutover (idempotent).
  set +e
  ensure_nginx_zdt
  zdt_rc=$?
  set -e
  if [[ "$zdt_rc" -ne 0 ]]; then
    fail_deploy "failed to wire nginx for zero-downtime cutover"
  fi

  # Recreate workers only when Compose detects changes (no --force-recreate).
  # Live app on :3000 keeps serving the site during this step.
  set +e
  docker compose up -d --no-deps --remove-orphans db whisper kokoro
  workers_rc=$?
  set -e
  if [[ "$workers_rc" -ne 0 ]]; then
    fail_deploy "compose up for db/whisper/kokoro failed (exit ${workers_rc})"
  fi

  set +e
  require_cms_schema
  schema_rc=$?
  set -e
  if [[ "$schema_rc" -ne 0 ]]; then
    fail_deploy "CMS schema missing on live database (abort before cutover)"
  fi

  cleanup_candidate
  echo "starting app-candidate on 127.0.0.1:3001 (edge still on :3000)..."
  set +e
  docker compose -p uv-candidate -f docker-compose.candidate.yml up -d --no-build
  cand_rc=$?
  set -e
  if [[ "$cand_rc" -ne 0 ]]; then
    fail_deploy "app-candidate failed to start (exit ${cand_rc})"
  fi

  set +e
  wait_http_ok "http://127.0.0.1:3001/" 90
  health_rc=$?
  set -e
  if [[ "$health_rc" -ne 0 ]]; then
    docker logs --tail 100 app-candidate >&2 || true
    fail_deploy "app-candidate health check failed on :3001 (edge left on :3000)"
  fi

  echo "zero-downtime: nginx → :3001 (candidate) while old app still on :3000..."
  set +e
  switch_nginx_upstream 3001
  flip_rc=$?
  set -e
  if [[ "$flip_rc" -ne 0 ]]; then
    fail_deploy "nginx flip to candidate :3001 failed (edge left on :3000)"
  fi

  set +e
  wait_edge_http_ok 30
  edge_rc=$?
  set -e
  if [[ "$edge_rc" -ne 0 ]]; then
    point_nginx_at_production
    fail_deploy "nginx edge unhealthy after flip to :3001 — reverted edge to :3000"
  fi

  echo "cutover: recreating production app on :3000 (traffic on candidate)..."
  set +e
  docker compose up -d --no-deps --no-build --force-recreate app
  app_rc=$?
  set -e
  if [[ "$app_rc" -ne 0 ]]; then
    fail_deploy "production app cutover failed (exit ${app_rc}) — traffic was on :3001"
  fi

  set +e
  wait_http_ok "http://127.0.0.1:3000/" 90
  prod_rc=$?
  set -e
  if [[ "$prod_rc" -ne 0 ]]; then
    docker logs --tail 100 app >&2 || true
    fail_deploy "production app health check failed on :3000 after cutover"
  fi

  echo "zero-downtime: nginx → :3000 (new app)..."
  set +e
  switch_nginx_upstream 3000
  flip_back_rc=$?
  set -e
  if [[ "$flip_back_rc" -ne 0 ]]; then
    # New app is already healthy — do not roll back images; keep candidate until edge flips.
    echo "::error::Deploy (${RELEASE_TAG}): nginx flip back to :3000 failed. New app healthy on :3000; candidate left on :3001." >&2
    rolling_back=1
    trap - EXIT
    exit 1
  fi

  set +e
  wait_edge_http_ok 30
  edge_back_rc=$?
  set -e
  if [[ "$edge_back_rc" -ne 0 ]]; then
    # Revert edge to candidate (still up) rather than rolling back the new app image.
    switch_nginx_upstream 3001 >/dev/null 2>&1 || true
    echo "::error::Deploy (${RELEASE_TAG}): nginx edge unhealthy on :3000 — traffic left on candidate :3001." >&2
    rolling_back=1
    trap - EXIT
    exit 1
  fi

  # SEO smoke on the public edge (nginx) and directly on the new app.
  # Edge must show apex robots (snippet and/or Next). Direct :3000 verifies the image bake.
  # Responses are files. Do not pipe them into grep (same SIGPIPE failure as the homepage probe).
  echo "smoke: robots.txt / sitemap.xml must use https://unlockedventures.com"
  seo_dir="$(mktemp -d)"
  curl -ksS --max-time 10 -o "${seo_dir}/robots-edge" \
    -H 'Host: unlockedventures.com' https://127.0.0.1/robots.txt 2>/dev/null \
    || curl -fsS --max-time 10 -o "${seo_dir}/robots-edge" \
      -H 'Host: unlockedventures.com' http://127.0.0.1/robots.txt \
    || : >"${seo_dir}/robots-edge"
  curl -fsS --max-time 10 -o "${seo_dir}/robots" \
    -H 'Host: unlockedventures.com' \
    -H 'X-Forwarded-Host: unlockedventures.com' \
    -H 'X-Forwarded-Proto: https' \
    http://127.0.0.1:3000/robots.txt || : >"${seo_dir}/robots"
  curl -fsS --max-time 10 -o "${seo_dir}/sitemap" \
    -H 'Host: unlockedventures.com' \
    -H 'X-Forwarded-Host: unlockedventures.com' \
    -H 'X-Forwarded-Proto: https' \
    http://127.0.0.1:3000/sitemap.xml || : >"${seo_dir}/sitemap"
  cat "${seo_dir}/robots-edge" "${seo_dir}/robots" "${seo_dir}/sitemap" >"${seo_dir}/seo-combined"
  echo "smoke: edge robots full:"
  sed -n '1,20p' "${seo_dir}/robots-edge"
  echo "smoke: app robots full:"
  sed -n '1,20p' "${seo_dir}/robots"
  if file_has_ere "${seo_dir}/seo-combined" '127\.0\.0\.1|localhost'; then
    echo "smoke: matching lines:" >&2
    grep -aE '127\.0\.0\.1|localhost' "${seo_dir}/seo-combined" | head -n 20 >&2 || true
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: robots/sitemap still contain loopback/localhost"
  fi
  if ! file_has_fixed "${seo_dir}/robots-edge" 'https://unlockedventures.com'; then
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: edge robots.txt missing https://unlockedventures.com"
  fi
  if ! file_has_fixed "${seo_dir}/robots" 'https://unlockedventures.com'; then
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: app robots.txt missing https://unlockedventures.com"
  fi
  if file_has_ere "${seo_dir}/robots-edge" '^[[:space:]]*Host:' \
    || file_has_ere "${seo_dir}/robots" '^[[:space:]]*Host:'; then
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: robots.txt still emits Host: (unrecognized by Google/Bing)"
  fi
  if ! file_has_fixed "${seo_dir}/robots-edge" 'Sitemap: https://unlockedventures.com/sitemap.xml'; then
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: edge robots.txt missing apex Sitemap line"
  fi
  if ! file_has_fixed "${seo_dir}/sitemap" '<loc>https://unlockedventures.com'; then
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: sitemap.xml missing apex <loc> URLs"
  fi
  if file_has_ere_i "${seo_dir}/sitemap" '<loc>[^<]*(test|demo)[^<]*</loc>'; then
    rm -rf "$seo_dir"
    fail_deploy "SEO smoke failed: sitemap.xml still lists test/demo podcast URLs"
  fi
  rm -rf "$seo_dir"
  echo "smoke: SEO origin ok"
  # Confirm nginx version string is not leaked (Server: nginx without /x.y is OK).
  headers_file="$(mktemp)"
  curl -ksSI --max-time 8 -o /dev/null -D "$headers_file" \
    --resolve unlockedventures.com:443:127.0.0.1 \
    -H 'Host: unlockedventures.com' https://unlockedventures.com/ 2>/dev/null || true
  tr -d '\r' <"$headers_file" >"${headers_file}.lf"
  server_hdr="$(grep -i '^server:' "${headers_file}.lf" | head -n1 || true)"
  echo "smoke: ${server_hdr:-server header absent}"
  if file_has_ere_i "${headers_file}.lf" '^server:.*nginx/[0-9]'; then
    rm -f "$headers_file" "${headers_file}.lf"
    fail_deploy "SEO smoke failed: nginx version still exposed in Server header (${server_hdr})"
  fi
  rm -f "$headers_file" "${headers_file}.lf"


  cleanup_candidate
fi

if ! containers_running; then
  for name in app db kokoro whisper; do
    if [[ "$(docker inspect -f '{{.State.Running}}' "$name" 2>/dev/null || echo false)" != true ]]; then
      docker logs --tail 80 "$name" >&2 || true
      fail_deploy "container not running after deploy: ${name}"
    fi
  done
fi

set +e
require_cms_schema
final_schema_rc=$?
set -e
if [[ "$final_schema_rc" -ne 0 ]]; then
  fail_deploy "CMS schema missing after deploy"
fi

echo "ok: app db kokoro whisper are running (release ${RELEASE_TAG})"
docker compose ps

# Clear EXIT trap before success cleanup so prune errors do not trigger rollback.
trap - EXIT
cleanup_after_success
REMOTE

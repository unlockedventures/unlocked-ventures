#!/usr/bin/env bash
# Wire host nginx so deploys can flip traffic between :3000 (app) and :3001 (candidate)
# without downtime. Idempotent — safe to run on every deploy.
#
# Replaces hardcoded `proxy_pass http://127.0.0.1:3000;` with:
#   include /etc/nginx/snippets/uv-backend.conf;
# and ensures that snippet exists (default → :3000).
#
# Also ensures:
#   - server_tokens off (hide nginx version)
#   - shared security-header snippet included next to the backend include
#   - edge robots.txt pin when the site file is writable (sudo if needed)
set -euo pipefail

snippet="${UV_NGINX_SNIPPET:-/etc/nginx/snippets/uv-backend.conf}"
security_snippet="${UV_NGINX_SECURITY_SNIPPET:-/etc/nginx/snippets/uv-security-headers.conf}"
site="${UV_NGINX_SITE:-/etc/nginx/sites-available/unlocked-venture}"
tokens_conf="${UV_NGINX_TOKENS_CONF:-/etc/nginx/conf.d/00-uv-server-tokens.conf}"

if ! command -v nginx >/dev/null 2>&1; then
  echo "nginx not installed — skip zero-downtime edge wiring" >&2
  exit 0
fi

if [[ ! -d "$(dirname "$snippet")" ]]; then
  echo "::error::nginx snippets dir missing: $(dirname "$snippet")" >&2
  exit 1
fi

umask 022

# Prefer sudo for root-owned site files; snippets/conf.d are often group-writable.
as_root() {
  if [[ "$(id -u)" -eq 0 ]]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
    sudo -n "$@"
  else
    "$@"
  fi
}

write_file() {
  local path="$1"
  local dir
  dir="$(dirname "$path")"
  as_root mkdir -p "$dir" 2>/dev/null || mkdir -p "$dir" 2>/dev/null || true
  if as_root tee "$path" >/dev/null; then
    return 0
  fi
  tee "$path" >/dev/null
}

site_writable() {
  [[ -f "$site" ]] || return 1
  if [[ -w "$site" ]]; then
    return 0
  fi
  if command -v sudo >/dev/null 2>&1 && sudo -n test -w "$site" 2>/dev/null; then
    return 0
  fi
  return 1
}

backup_site() {
  if [[ -f "$site" && ! -f "${site}.uv-zdt.bak" ]]; then
    as_root cp -a "$site" "${site}.uv-zdt.bak" 2>/dev/null || cp -a "$site" "${site}.uv-zdt.bak" 2>/dev/null || true
  fi
}

site_sed() {
  # Run sed -i against the site file with sudo when needed.
  if [[ -w "$site" ]]; then
    sed -i "$@" "$site"
  else
    as_root sed -i "$@" "$site"
  fi
}

# Hide nginx version / Server banner; rate zones; browser headers.
as_root mkdir -p "$(dirname "$tokens_conf")" 2>/dev/null || true
hide_server_conf="${UV_NGINX_HIDE_SERVER_CONF:-/etc/nginx/conf.d/00-uv-hide-server.conf}"

# Also force server_tokens off inside the site server block when present.
if [[ -f "$site" ]] && ! grep -Eq '^[[:space:]]*server_tokens[[:space:]]+off;' "$site"; then
  if site_writable; then
    backup_site
    site_sed '0,/server_name/{s/server_name\(.*\);/server_name\1;\n    server_tokens off;/}' || true
    echo "ensured server_tokens off in ${site}"
  else
    echo "::warning::${site} not writable — relying on conf.d server_tokens off" >&2
  fi
fi

# Shared browser hardening headers (duplicates Next middleware; fine at the edge).
write_file "$security_snippet" <<'EOF'
# Managed by unlocked-venture deploy — do not edit by hand during deploys.
proxy_hide_header X-Powered-By;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Resource-Policy "same-site" always;
add_header X-Permitted-Cross-Domain-Policies "none" always;
EOF
echo "ensured ${security_snippet}"

# Rate / connection zones (http context). Safe if already created by VPS hardener.
rate_conf="${UV_NGINX_RATE_CONF:-/etc/nginx/conf.d/00-uv-security-http.conf}"
write_file "$rate_conf" <<'EOF'
# Managed by unlocked-venture deploy — request flood baselines.
limit_req_zone $binary_remote_addr zone=uv_general:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=uv_admin:10m rate=2r/s;
limit_req_zone $binary_remote_addr zone=uv_login:10m rate=1r/s;
limit_conn_zone $binary_remote_addr zone=uv_conn:10m;
EOF
echo "ensured ${rate_conf}"

# Single hide-server conf (avoid duplicate server_tokens with older tokens files).
# headers-more is often a dynamic module — it may NOT appear in `nginx -V`.
as_root rm -f "$tokens_conf" 2>/dev/null || rm -f "$tokens_conf" 2>/dev/null || true
has_headers_more=0
if [[ -e /etc/nginx/modules-enabled/50-mod-http-headers-more-filter.conf ]] \
  || [[ -e /usr/share/nginx/modules-available/mod-http-headers-more-filter.conf ]] \
  || nginx -V 2>&1 | grep -qi 'headers-more'; then
  has_headers_more=1
fi
if [[ "$has_headers_more" -eq 1 ]]; then
  write_file "$hide_server_conf" <<'EOF'
# Managed by unlocked-venture deploy — strip Server banner (headers-more module).
server_tokens off;
more_clear_headers Server;
EOF
else
  write_file "$hide_server_conf" <<'EOF'
# Managed by unlocked-venture deploy — hide nginx version (Server: nginx remains).
server_tokens off;
EOF
fi
echo "ensured ${hide_server_conf} (headers-more=${has_headers_more})"

# Always refresh backend snippet so Host / X-Forwarded-* stay present (Next SEO URLs).
# Do NOT set proxy_http_version here — the site location block already has it; repeating
# it inside the include makes nginx -t fail with "proxy_http_version directive is duplicate".
write_file "$snippet" <<'EOF'
# Managed by unlocked-venture deploy — do not edit by hand during deploys.
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_pass http://127.0.0.1:3000;
EOF
echo "ensured ${snippet} → :3000 (with forwarded headers)"

# Pin robots.txt at the edge so SEO origin cannot depend on Next compile/env bake.
robots_snippet="${UV_NGINX_ROBOTS_SNIPPET:-/etc/nginx/snippets/uv-robots.conf}"
write_file "$robots_snippet" <<'EOF'
# Managed by unlocked-venture deploy — static robots for the public apex domain.
# No Host: directive (Google/Bing unrecognized); Sitemap is absolute HTTPS apex.
default_type text/plain;
return 200 "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\nDisallow: /studio\nDisallow: /studio/\n\nSitemap: https://unlockedventures.com/sitemap.xml\n";
EOF
echo "ensured ${robots_snippet}"
if [[ -f "$site" ]] && ! grep -Fq 'include /etc/nginx/snippets/uv-robots.conf;' "$site"; then
  if site_writable; then
    backup_site
    # Insert into the unlockedventures.com proxy server (not IP catchall / Certbot stub).
    # First-server_name sed wrongly targets the default_server block.
    _uv_robots_py="$(mktemp)"
    cat > "$_uv_robots_py" <<'PY'
import pathlib, sys

path = pathlib.Path(sys.argv[1])
text = path.read_text()
marker = "include /etc/nginx/snippets/uv-robots.conf;"
if marker in text:
    raise SystemExit(0)

insert = "  location = /robots.txt { include /etc/nginx/snippets/uv-robots.conf; }\n\n"
parts = text.split("server {")
rebuilt = [parts[0]]
wired = False
for part in parts[1:]:
    chunk = part
    is_proxy = ("location /" in chunk) and (
        "proxy_pass" in chunk or "uv-backend.conf" in chunk
    )
    if (
        not wired
        and "unlockedventures.com" in chunk
        and is_proxy
        and marker not in chunk
    ):
        for loc in ("  location / {", "\tlocation / {", "    location / {", "location / {"):
            idx = chunk.find(loc)
            if idx >= 0:
                chunk = chunk[:idx] + insert + chunk[idx:]
                wired = True
                break
    rebuilt.append(chunk)

final = rebuilt[0] + "".join("server {" + p for p in rebuilt[1:])
path.write_text(final)
raise SystemExit(0 if wired or marker in path.read_text() else 1)
PY
    if as_root python3 "$_uv_robots_py" "$site"; then
      if grep -Fq 'include /etc/nginx/snippets/uv-robots.conf;' "$site"; then
        echo "wired ${site} to include uv-robots.conf for /robots.txt"
      else
        echo "::warning::Could not auto-wire uv-robots.conf into ${site}; Next robots route must serve apex URLs." >&2
      fi
    else
      echo "::warning::Could not auto-wire uv-robots.conf into ${site}; Next robots route must serve apex URLs." >&2
    fi
    rm -f "$_uv_robots_py"
  else
    echo "::warning::${site} not writable — skip uv-robots.conf wire; Next robots route must serve apex URLs." >&2
  fi
fi

if [[ ! -f "$site" ]]; then
  echo "nginx site ${site} missing — skip auto-wire (manual edge?)" >&2
  as_root nginx -t
  as_root nginx -s reload
  echo "nginx zero-downtime edge ready (snippet ${snippet})"
  exit 0
fi

if grep -Fq "include ${snippet};" "$site" \
  || grep -Fq 'include /etc/nginx/snippets/uv-backend.conf;' "$site"; then
  echo "nginx already includes uv-backend snippet"
else
  if ! grep -Eq 'proxy_pass[[:space:]]+http://127\.0\.0\.1:3000;' "$site"; then
    echo "::error::Cannot auto-wire ${site}: no proxy_pass to 127.0.0.1:3000 and no uv-backend include." >&2
    exit 1
  fi
  if ! site_writable; then
    echo "::error::${site} not writable (need passwordless sudo or write access) to wire uv-backend.conf" >&2
    exit 1
  fi
  backup_site
  # shellcheck disable=SC2016
  site_sed 's|proxy_pass[[:space:]]\+http://127\.0\.0\.1:3000;|include /etc/nginx/snippets/uv-backend.conf;|g'
  if ! grep -Fq 'include /etc/nginx/snippets/uv-backend.conf;' "$site"; then
    echo "::error::Failed to wire uv-backend include into ${site}" >&2
    exit 1
  fi
  echo "wired ${site} to include uv-backend.conf"
fi

# Include security headers next to the backend include when missing.
if grep -Fq 'include /etc/nginx/snippets/uv-backend.conf;' "$site" \
  && ! grep -Fq 'include /etc/nginx/snippets/uv-security-headers.conf;' "$site"; then
  if site_writable; then
    backup_site
    site_sed 's|include /etc/nginx/snippets/uv-backend.conf;|include /etc/nginx/snippets/uv-backend.conf;\n    include /etc/nginx/snippets/uv-security-headers.conf;|g'
    if grep -Fq 'include /etc/nginx/snippets/uv-security-headers.conf;' "$site"; then
      echo "wired ${site} to include uv-security-headers.conf"
    else
      echo "::warning::Could not wire uv-security-headers.conf into ${site}" >&2
    fi
  else
    echo "::warning::${site} not writable — skip uv-security-headers.conf wire" >&2
  fi
fi

# Canonical host: force HTTP redirects to https://unlockedventures.com (not $host),
# so http://www… is one hop to the apex. Do not add a separate www server in conf.d —
# the primary site already lists www in server_name (duplicate would be ignored), and a
# listen 443 www block in conf.d steals the default SSL vhost.
apex_host="unlockedventures.com"
www_redirect_conf="${UV_NGINX_WWW_REDIRECT_CONF:-/etc/nginx/conf.d/00-uv-www-to-apex.conf}"
# Remove any prior conf.d www experiment so it cannot remain the default SSL server.
if [[ -f "$www_redirect_conf" ]]; then
  as_root rm -f "$www_redirect_conf" 2>/dev/null || rm -f "$www_redirect_conf" 2>/dev/null || true
  echo "removed ${www_redirect_conf} (canonical redirects live in the primary site + Next middleware)"
fi

if [[ -f "$site" ]] && grep -Eq 'return[[:space:]]+301[[:space:]]+https://\$host\$request_uri' "$site"; then
  if site_writable; then
    backup_site
    site_sed 's|return[[:space:]]\+301[[:space:]]\+https://\$host\$request_uri;|return 301 https://unlockedventures.com$request_uri;|g'
    echo "rewrote HTTP \$host redirects in ${site} to https://${apex_host}"
  else
    echo "::warning::${site} not writable — could not rewrite HTTP \$host redirects to apex" >&2
  fi
fi

# Raise proxy header hash so Host + X-Forwarded-* from uv-backend.conf are not dropped.
proxy_hash_conf="${UV_NGINX_PROXY_HASH_CONF:-/etc/nginx/conf.d/00-uv-proxy-headers-hash.conf}"
write_file "$proxy_hash_conf" <<'EOF'
# Managed by unlocked-venture deploy — fit Host + X-Forwarded-* proxy_set_header set.
proxy_headers_hash_max_size 1024;
proxy_headers_hash_bucket_size 128;
EOF
echo "ensured ${proxy_hash_conf}"

as_root nginx -t
as_root nginx -s reload
echo "nginx zero-downtime edge ready (snippet ${snippet})"

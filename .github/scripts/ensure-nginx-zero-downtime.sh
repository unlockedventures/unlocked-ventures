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

# Homepage images are /api/media/file/<filename>. location / applies
# uv_general (10r/s, burst 20) and uv_conn 20, so a fast client gets nginx 503
# and the browser does not retry. Serve the flat file from disk when nginx can
# read it. On 403/404, proxy to Node with a cache. An explicit high limit_req
# here replaces any inherited server-level limit.
media_dir="${UV_MEDIA_DIR:-/var/lib/unlocked-venture/media}"
if [[ "${media_dir}" != /* ]]; then
  media_dir="$(pwd)/${media_dir#./}"
fi
media_conf="${UV_NGINX_MEDIA_CONF:-/etc/nginx/conf.d/00-uv-media.conf}"
media_cache="${UV_NGINX_MEDIA_CACHE:-/var/cache/nginx/uv-media}"
nginx_user="www-data"
if [[ -r /etc/nginx/nginx.conf ]]; then
  _nginx_user="$(awk '/^[[:space:]]*user[[:space:]]/{gsub(/;/,"",$2); print $2; exit}' /etc/nginx/nginx.conf)"
  if [[ -n "${_nginx_user}" ]]; then
    nginx_user="${_nginx_user}"
  fi
fi
as_root mkdir -p "${media_cache}" 2>/dev/null || mkdir -p "${media_cache}" 2>/dev/null || true
if id "${nginx_user}" >/dev/null 2>&1; then
  as_root chown "${nginx_user}:${nginx_user}" "${media_cache}" 2>/dev/null || true
fi
as_root chmod 700 "${media_cache}" 2>/dev/null || true
if [[ -d "${media_dir}" ]] && id "${nginx_user}" >/dev/null 2>&1 && command -v setfacl >/dev/null 2>&1; then
  _traverse="${media_dir}"
  while [[ "${_traverse}" != "/" ]]; do
    _mode="$(stat -c %a "${_traverse}" 2>/dev/null || echo 0)"
    _other=$((10#${_mode: -1}))
    if (( _other % 2 == 1 )); then
      break
    fi
    as_root setfacl -m "u:${nginx_user}:--x" "${_traverse}" 2>/dev/null || true
    _traverse="$(dirname "${_traverse}")"
  done
  if as_root setfacl -R -m "u:${nginx_user}:rX" -m "d:u:${nginx_user}:rX" "${media_dir}"; then
    echo "nginx user ${nginx_user} can read ${media_dir} via ACL"
  else
    echo "::warning::could not grant ${nginx_user} read on ${media_dir}; media falls back to Node" >&2
  fi
fi
write_file "${media_conf}" <<'EOF'
# Managed by unlocked-venture deploy — public /api/media/file/ only.
# Explicit zone so this location does not inherit uv_general (10r/s).
limit_req_zone $binary_remote_addr zone=uv_media:10m rate=10000r/s;
limit_conn_zone $binary_remote_addr zone=uv_media_conn:10m;
limit_conn_zone $binary_remote_addr zone=uv_media_origin:10m;
proxy_cache_path /var/cache/nginx/uv-media levels=1:2 keys_zone=uv_media_cache:16m max_size=2g inactive=7d use_temp_path=off;
EOF
echo "ensured ${media_conf}"

if [[ -f "$site" ]] && site_writable; then
  backup_site
  _uv_media_py="$(mktemp)"
  cat > "$_uv_media_py" <<'PY'
import pathlib, re, sys

path = pathlib.Path(sys.argv[1])
media_dir = sys.argv[2].rstrip("/")
http2_style = sys.argv[3] if len(sys.argv) > 3 else "listen"
if http2_style not in ("on", "listen"):
    raise SystemExit(2)
if not re.fullmatch(r"/[A-Za-z0-9_./-]+", media_dir):
    raise SystemExit(2)

def enable_http2(chunk, style):
    if "unlockedventures.com" not in chunk:
        return chunk
    if not re.search(r"listen[^;]*\b443\b", chunk):
        return chunk
    if style == "on":
        chunk = re.sub(r"(listen[^;]*\b443\b[^;]*)\s+http2\b", r"\1", chunk)
        if not re.search(r"^\s*http2\s+on\s*;", chunk, re.M):
            chunk = re.sub(
                r"(server_name[^;]*unlockedventures\.com[^;]*;[^\n]*\n)",
                r"\1  http2 on;\n",
                chunk,
                count=1,
            )
    else:
        def add_flag(match):
            line = match.group(0)
            if re.search(r"\bhttp2\b", line):
                return line
            return line[:-1] + " http2;"

        chunk = re.sub(r"listen[^;]*\b443\b[^;]*;", add_flag, chunk)
    if "http2_max_concurrent_streams" not in chunk:
        chunk = re.sub(
            r"(server_name[^;]*unlockedventures\.com[^;]*;[^\n]*\n)",
            r"\1  http2_max_concurrent_streams 256;\n",
            chunk,
            count=1,
        )
    return chunk

text = path.read_text()
text = re.sub(r"[ \t]*# BEGIN uv-media-files\n.*?# END uv-media-files\n+", "", text, flags=re.S)
text = re.sub(r"[ \t]*location \^~ /api/media/file/ \{[^}]*\}\n*", "", text)

canon = """  # BEGIN uv-media-files
  # Flat public files only. Subpaths (podcast-audio) stay on the app.
  location ~ ^/api/media/file/([^/]+)$ {
    limit_req zone=uv_media burst=10000 nodelay;
    limit_conn uv_media_conn 1024;
    alias __MEDIA_DIR__/$1;
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    open_file_cache max=2000 inactive=60s;
    open_file_cache_valid 30s;
    open_file_cache_min_uses 1;
    gzip on;
    gzip_comp_level 5;
    gzip_min_length 256;
    gzip_types image/svg+xml;
    gzip_vary on;
    include /etc/nginx/snippets/uv-security-headers.conf;
    add_header Cache-Control "public, max-age=3600, stale-while-revalidate=86400" always;
    error_page 403 404 = @uv_media_app;
  }

  location @uv_media_app {
    limit_req zone=uv_media burst=10000 nodelay;
    limit_conn uv_media_origin 128;
    proxy_cache uv_media_cache;
    proxy_cache_key $uri;
    proxy_cache_valid 200 206 10m;
    proxy_cache_lock on;
    proxy_cache_revalidate on;
    proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
    proxy_ignore_headers Cache-Control Expires Set-Cookie Vary;
    proxy_hide_header Set-Cookie;
    include /etc/nginx/snippets/uv-backend.conf;
    include /etc/nginx/snippets/uv-security-headers.conf;
    add_header Cache-Control "public, max-age=600, stale-while-revalidate=86400" always;
    gzip on;
    gzip_comp_level 5;
    gzip_min_length 256;
    gzip_types image/svg+xml;
    gzip_proxied any;
    gzip_vary on;
    proxy_http_version 1.1;
    proxy_buffering on;
  }
  # END uv-media-files
"""
canon = canon.replace("__MEDIA_DIR__", media_dir)

parts = text.split("server {")
rebuilt = [parts[0]]
wired = False
for part in parts[1:]:
    chunk = enable_http2(part, http2_style)
    is_proxy = ("uv-backend.conf" in chunk) and ("unlockedventures.com" in chunk)
    if is_proxy and "# BEGIN uv-media-files" not in chunk:
        for loc in ("  location / {", "\tlocation / {", "    location / {", "location / {"):
            idx = chunk.find(loc)
            if idx >= 0:
                chunk = chunk[:idx] + canon + chunk[idx:]
                wired = True
                break
    rebuilt.append(chunk)

final = rebuilt[0] + "".join("server {" + p for p in rebuilt[1:])
if not wired:
    raise SystemExit(1)
path.write_text(final)
raise SystemExit(0)
PY
  http2_style=listen
  if nginx -v 2>&1 | grep -Eq 'nginx/([2-9]|1\.([3-9][0-9]|2[5-9]))'; then
    http2_style=on
  fi
  if as_root python3 "$_uv_media_py" "$site" "$media_dir" "$http2_style"; then
    if grep -Fq '# BEGIN uv-media-files' "$site" && grep -Fq "alias ${media_dir}/" "$site"; then
      echo "ensured ${site} serves /api/media/file/ from ${media_dir} (fallback to Node cache)"
    else
      echo "::error::media location script succeeded but ${site} has no uv-media-files block" >&2
      rm -f "$_uv_media_py"
      exit 1
    fi
  else
    echo "::error::Could not wire /api/media/file/ disk location into ${site}" >&2
    rm -f "$_uv_media_py"
    exit 1
  fi
  rm -f "$_uv_media_py"
elif [[ -f "$site" ]] && grep -q 'limit_req zone=uv_general' "$site"; then
  echo "::error::${site} not writable — image requests stay on uv_general 10r/s" >&2
  exit 1
fi

as_root nginx -t
as_root nginx -s reload
echo "nginx zero-downtime edge ready (snippet ${snippet})"

#!/usr/bin/env bash
# Build a local .env from Actions secrets and scp it to the VPS (mode 600).
# Does not echo secret values.
set -euo pipefail

: "${IONOS_HOST:?}"
: "${IONOS_SSH_USER:?}"
: "${IONOS_APP_PATH:?}"
: "${DATABASE_URL:?}"
: "${PAYLOAD_SECRET:?}"
: "${TRANSCRIBER_SECRET:?}"
: "${GEMINI_API_KEY:?}"
: "${NEXT_PUBLIC_SERVER_URL:?}"

# LinkedIn posting is optional. When any of the four values is set, all four must be set.
linkedin_present=0
for name in LINKEDIN_CLIENT_ID LINKEDIN_CLIENT_SECRET LINKEDIN_REDIRECT_URI LINKEDIN_TOKEN_KEY; do
  value="$(printf '%s' "${!name:-}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  printf -v "$name" '%s' "$value"
  if [[ -n "$value" ]]; then
    linkedin_present=$((linkedin_present + 1))
  fi
done
if [[ "$linkedin_present" -ne 0 && "$linkedin_present" -ne 4 ]]; then
  echo "::error::LinkedIn posting needs LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_REDIRECT_URI and LINKEDIN_TOKEN_KEY together." >&2
  exit 1
fi
if [[ "$linkedin_present" -eq 4 ]]; then
  if [[ "$LINKEDIN_REDIRECT_URI" != "https://unlockedventures.com/api/linkedin/callback" ]]; then
    echo "::error::LINKEDIN_REDIRECT_URI must be https://unlockedventures.com/api/linkedin/callback" >&2
    exit 1
  fi
  if [[ ! "$LINKEDIN_TOKEN_KEY" =~ ^[0-9a-fA-F]{64}$ ]]; then
    echo "::error::LINKEDIN_TOKEN_KEY must be 64 hexadecimal characters." >&2
    exit 1
  fi
fi

umask 077
env_file="$(mktemp)"
trap 'rm -f -- "$env_file"' EXIT

# Compose DNS: app must reach Postgres as hostname "db" on network unlocked-venture.
if [[ "$DATABASE_URL" != *@db:* && "$DATABASE_URL" != *@db/* ]]; then
  echo "::error::DATABASE_URL must use Compose hostname 'db' (e.g. postgresql://payload:payload@db:5432/unlocked_ventures)." >&2
  exit 1
fi

# Public site origin — reject loopback / http so sitemap/robots/OG cannot ship broken URLs.
# Note: do not use bash case patterns like *[::1]* — `[...]` is a character class and
# would falsely reject any https:// URL because of the colon.
public_url="$(printf '%s' "${NEXT_PUBLIC_SERVER_URL}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//;s|/*$||')"
public_url_lc="$(printf '%s' "$public_url" | tr '[:upper:]' '[:lower:]')"
if [[ "$public_url_lc" == *'127.0.0.1'* || "$public_url_lc" == *'localhost'* || "$public_url_lc" == *'0.0.0.0'* || "$public_url_lc" == *'[::1]'* ]]; then
  echo "::error::NEXT_PUBLIC_SERVER_URL must be the public HTTPS origin (got a loopback/localhost value)." >&2
  exit 1
fi
if [[ "$public_url_lc" != https://* ]]; then
  echo "::error::NEXT_PUBLIC_SERVER_URL must start with https:// (e.g. https://unlockedventures.com)." >&2
  exit 1
fi
# Prefer apex for canonical SEO when the www variant is supplied.
if [[ "$public_url_lc" == "https://www.unlockedventures.com" ]]; then
  public_url="https://unlockedventures.com"
  public_url_lc="$public_url"
fi
if [[ "$public_url_lc" != "https://unlockedventures.com" ]]; then
  echo "::error::NEXT_PUBLIC_SERVER_URL must be exactly https://unlockedventures.com (got a different public origin)." >&2
  exit 1
fi
NEXT_PUBLIC_SERVER_URL="https://unlockedventures.com"

# UV_DATA_DIR / UV_MEDIA_DIR: durable Postgres + uploads on the VPS disk (outside image layers)
# SITE_URL mirrors the public origin for server-side readers (not Next-inlined).
cat >"$env_file" <<EOF
DATABASE_URL=${DATABASE_URL}
PAYLOAD_SECRET=${PAYLOAD_SECRET}
TRANSCRIBER_SECRET=${TRANSCRIBER_SECRET}
GEMINI_API_KEY=${GEMINI_API_KEY}
NEXT_PUBLIC_SERVER_URL=${NEXT_PUBLIC_SERVER_URL}
SITE_URL=${NEXT_PUBLIC_SERVER_URL}
KOKORO_BASE_URL=http://kokoro:8880
WHISPER_MODEL=${WHISPER_MODEL:-small}
TRANSCRIBER_TIMEOUT_SECONDS=${TRANSCRIBER_TIMEOUT_SECONDS:-43200}
GENERATION_LOCK_HOURS=${GENERATION_LOCK_HOURS:-12}
KOKORO_TIMEOUT_MS=${KOKORO_TIMEOUT_MS:-1800000}
UV_DATA_DIR=${UV_DATA_DIR:-/var/lib/unlocked-venture}
UV_MEDIA_DIR=${UV_MEDIA_DIR:-/var/lib/unlocked-venture/media}
ENSURE_SCHEMA_STRICT=1
EOF

if [[ "$linkedin_present" -eq 4 ]]; then
  {
    printf 'LINKEDIN_CLIENT_ID=%s\n' "$LINKEDIN_CLIENT_ID"
    printf 'LINKEDIN_CLIENT_SECRET=%s\n' "$LINKEDIN_CLIENT_SECRET"
    printf 'LINKEDIN_REDIRECT_URI=%s\n' "$LINKEDIN_REDIRECT_URI"
    printf 'LINKEDIN_TOKEN_KEY=%s\n' "$LINKEDIN_TOKEN_KEY"
  } >>"$env_file"
fi

# shellcheck source=ionos-ssh.sh
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/ionos-ssh.sh"

remote="${IONOS_SSH_USER}@${IONOS_HOST}"
ionos_scp \
  "$env_file" "${remote}:${IONOS_APP_PATH}/.env"
ionos_ssh \
  "$remote" "chmod 600 -- $(printf '%q' "${IONOS_APP_PATH}/.env")"

echo "wrote remote .env (mode 600) at ${IONOS_APP_PATH}/.env"

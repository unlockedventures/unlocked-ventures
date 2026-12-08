# Homepage and text probes for Deploy IONOS.
# Source this file. Do not execute it.
#
# These helpers grep files. They never pipe a payload into grep.
# `set -o pipefail` plus `grep -q` on a pipe false-fails a healthy page: grep
# exits at the first match, the writer gets SIGPIPE (141), and the pipeline
# fails even though the brand text is present. prod-2026.12.4 rolled back
# because of that. A body larger than the kernel pipe buffer (~64KB) hits it.
# The live homepage is about 115KB.

# A database-error string inside a full homepage must not veto cutover.
# Postgres error documents are a few KB. The live homepage is about 115KB.
SITE_HEALTH_ERROR_PAGE_MAX=32768
SITE_HEALTH_REASON=""

site_health_is_gzip() {
  local file="$1"
  local b1 b2
  [[ -s "$file" ]] || return 1
  b1="$(od -An -tu1 -N1 -- "$file" 2>/dev/null | tr -d '[:space:]')"
  b2="$(od -An -tu1 -j1 -N1 -- "$file" 2>/dev/null | tr -d '[:space:]')"
  [[ "$b1" == "31" && "$b2" == "139" ]]
}

file_has_fixed() {
  local file="$1"
  local needle="$2"
  [[ -f "$file" ]] || return 1
  grep -aqF -e "$needle" -- "$file"
}

file_has_ere() {
  local file="$1"
  local pattern="$2"
  [[ -f "$file" ]] || return 1
  grep -aEq -e "$pattern" -- "$file"
}

file_has_ere_i() {
  local file="$1"
  local pattern="$2"
  [[ -f "$file" ]] || return 1
  grep -aiEq -e "$pattern" -- "$file"
}

# True when the file is the Unlocked Ventures homepage, not a bare 200 or an error page.
# Sets SITE_HEALTH_REASON. Gzip bodies are decoded before the check.
body_looks_like_site() {
  local file="$1"
  local probe="$file"
  local decoded=""
  local rc=1
  SITE_HEALTH_REASON="empty"
  [[ -s "$file" ]] || return 1

  if site_health_is_gzip "$file"; then
    decoded="$(mktemp)"
    if ! gzip -dc -- "$file" >"$decoded" 2>/dev/null || [[ ! -s "$decoded" ]]; then
      rm -f "$decoded"
      SITE_HEALTH_REASON="gzip-body-undecodable"
      return 1
    fi
    probe="$decoded"
  fi

  _site_health_judge "$probe"
  rc=$?
  if [[ -n "$decoded" ]]; then
    rm -f "$decoded"
  fi
  return "$rc"
}

_site_health_judge() {
  local probe="$1"
  local size error=0 phrase=0 loose=0 wordmark=0
  size="$(wc -c <"$probe" | tr -d '[:space:]')"

  if file_has_ere "$probe" 'relation "[^"]+" does not exist|Failed query:'; then
    error=1
  fi
  if file_has_fixed "$probe" 'Unlocked Ventures'; then
    phrase=1
  fi
  if file_has_ere_i "$probe" 'unlocked[[:space:]]+ventures|<title>[^<]*unlocked|aria-label="[^"]*unlocked'; then
    loose=1
  fi
  if file_has_ere "$probe" '/brand/unlocked-ventures-wordmark|/brand/brand-logo'; then
    wordmark=1
  fi

  # Short DB error documents fail even when they mention a logo or the brand.
  if [[ "$error" -eq 1 && "$size" -lt "$SITE_HEALTH_ERROR_PAGE_MAX" ]]; then
    SITE_HEALTH_REASON="short-database-error"
    return 1
  fi
  if [[ "$phrase" -eq 1 || "$loose" -eq 1 ]]; then
    SITE_HEALTH_REASON="ok"
    return 0
  fi
  if [[ "$error" -eq 1 ]]; then
    SITE_HEALTH_REASON="database-error-without-brand"
    return 1
  fi
  if [[ "$wordmark" -eq 1 ]]; then
    SITE_HEALTH_REASON="ok"
    return 0
  fi
  SITE_HEALTH_REASON="no-brand-marker"
  return 1
}

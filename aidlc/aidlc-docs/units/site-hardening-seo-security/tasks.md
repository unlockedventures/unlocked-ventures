# Tasks: Site hardening — SEO URLs and browser security

Project: Unlocked Ventures

## Work

- [x] Harden `getSiteURL()` against loopback production URLs
- [x] Middleware: www→apex (force HTTPS), HSTS, mild CSP, admin noindex
- [x] Middleware matcher includes robots/sitemap so www cannot skip redirect
- [x] Baseline headers in `next.config.ts`
- [x] Dockerfile / Compose bake public HTTPS origin
- [x] write-remote-env rejects loopback/http; writes `SITE_URL`
- [x] nginx ensure: `server_tokens off` + security-header snippet
- [x] nginx ensure: conf.d www→`https://unlockedventures.com` (HTTP + HTTPS when cert present)
- [x] Compose validate

- [x] robots.txt route + edge Host removal + nginx proxy-server wire

## Checks

- `bash .github/scripts/validate-compose.sh` — passed
- write-remote-env URL guard dry-run — ok
- Live: apex HTTPS robots/sitemap OK on `prod-2026.11.12`
- Live www→apex one-hop — verify after next prod tag

## Remaining (operator / DNS)

- Optional `/admin` IP / VPN allowlist (needs real CIDRs)
- IONOS: DKIM; strengthen SPF/DMARC; DNSSEC; CAA

- Live: `/robots.txt` apex Sitemap, no Host — edge pin verified 2026-11-30

# Audit: Site hardening — SEO URLs and browser security

Project: Unlocked Ventures

## 2026-11-30

- Reviewed Gaurang’s findings (SEO URLs, www dual-host, security headers,
  admin exposure, email auth, DNSSEC/CAA).
- Root cause of sitemap/robots loopback: production Dockerfile build placeholder
  `NEXT_PUBLIC_SERVER_URL=http://127.0.0.1:3000` (deploy packaging left unchanged
  per request).
- App fix: `getSiteURL()` ignores non-public origins when `NODE_ENV=production`
  and falls back to `https://unlockedventures.com`.
- Added Next middleware + `next.config` headers for www redirect and browser
  hardening without touching Docker/Compose/Actions.
- Email/DNS/nginx version / admin IP lock-down recorded as operator follow-ups.
- Follow-up (still same unit): deploy packaging now bakes
  `NEXT_PUBLIC_SERVER_URL=https://unlockedventures.com` by default; Compose
  passes the build-arg; `write-remote-env.sh` rejects loopback/http and writes
  `SITE_URL`; nginx ensure script adds `server_tokens off` + security-header
  snippet. Compose validate passed locally.

## 2026-11-30
- Forced www→https://unlockedventures.com in middleware (all paths except static assets).
- nginx ensure writes conf.d www→apex redirect (HTTP always; HTTPS when LE cert present) and rewrites HTTP `$host` redirects to apex when the site file is writable.

## 2026-11-30 (robots.txt)

- Replaced Metadata `src/app/robots.ts` with `src/app/robots.txt/route.ts`
  (hardcoded apex Sitemap, same pattern as sitemap.xml route).
- Removed `Host:` from robots body (unrecognized by Google/Bing; Yandex-only).
- Fixed nginx edge wire: previous first-`server_name` sed hit the IP catchall and
  never pinned `/robots.txt`; now inserts into the unlockedventures.com proxy
  server. Live VPS wired + reloaded; verified
  `https://unlockedventures.com/robots.txt` has apex Sitemap and no Host.
- Smoke: reject `Host:` and require apex Sitemap line.

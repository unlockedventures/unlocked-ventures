# Requirements: Site hardening — SEO URLs and browser security

Project: Unlocked Ventures

## Functional requirements

- FR-1: In production, public absolute URLs ignore loopback build placeholders
  and resolve to `https://unlockedventures.com` when no valid public origin is set.
- FR-2: Local development (`NODE_ENV !== 'production'`) may still use localhost.
- FR-3: Requests whose host is `www.unlockedventures.com` (http or https, any
  path including robots/sitemap) redirect to `https://unlockedventures.com`
  with the same path and query (308 at Next; 301 at nginx when wired).
- FR-4: App responses include baseline browser security headers; HSTS only for
  the production domain; CSP not applied to `/admin` or `/api`.

## Content and compatibility

No Payload schema, seed, or editorial content changes. Slugs/routes unchanged.

## Authorization and data protection

Admin remains Payload-authenticated. This change does not replace nginx IP
restriction; it only adds `X-Robots-Tag: noindex, nofollow` on `/admin`.

## Acceptance criteria

- AC-1: Given production runtime with baked `http://127.0.0.1:3000`, when
  sitemap/robots/metadata resolve the site URL, then the origin is
  `https://unlockedventures.com`.
- AC-2: Given Host `www.unlockedventures.com`, when a page (or robots/sitemap) is
  requested through Next middleware, then the response is a 308 to
  `https://unlockedventures.com/…` (HTTPS apex only).
- AC-3: Deploy packaging may update `.github/scripts` nginx ensure to prefer a
  one-hop `www` → apex redirect at the edge.

## Out of scope (operator)

- `/admin` IP allowlist
- DMARC/SPF/DKIM, DNSSEC, CAA

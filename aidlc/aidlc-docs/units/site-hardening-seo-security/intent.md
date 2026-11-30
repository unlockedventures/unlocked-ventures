# Intent: Site hardening — SEO URLs and browser security

Project: Unlocked Ventures

- Status: done
- Ticket or issue: none (review feedback from Gaurang via Saker)
- Owner: user request

## Business goal

Address review findings that hurt SEO and browser security where we can fix them
in application code, without changing deploy packaging or business/CMS logic.

## Users and stakeholders

- Public site visitors and search/social crawlers
- Editors (admin remains login-gated; no workflow change)
- Operators (DNS/email/nginx items remain outside this change)

## Scope

- Included: production-safe public site URL for sitemap/robots/canonical/OG;
  www→apex redirect in Next middleware; safe security headers from the app
- Excluded: Dockerfile / Compose / `.github` deploy workflow edits; nginx
  `server_tokens`, admin IP allowlists; DMARC/SPF/DKIM; DNSSEC/CAA

## Affected areas

- `src/lib/site-url.ts`, `src/middleware.ts`, `next.config.ts`
- SEO consumers: `src/app/sitemap.xml/route.ts`, `src/app/robots.txt/route.ts`, `src/lib/seo.ts`

## Constraints

- Do not break Payload admin, public pages, or podcast/CMS flows
- Do not edit deploy packaging boundary files
- Prefer apex `https://unlockedventures.com` as canonical host

## Success criteria

- Production sitemap/robots/OG do not emit `127.0.0.1` / `localhost`
- `www.unlockedventures.com` redirects to apex when the request hits Next
- Standard security headers present on app responses

## Risks and open questions

- Full admin lock-down and nginx version hiding need VPS/nginx (out of scope)
- Email/DNS auth need IONOS DNS changes (out of scope)
- CSP is intentionally mild on public pages and omitted on `/admin` / `/api`
  so Payload keeps working

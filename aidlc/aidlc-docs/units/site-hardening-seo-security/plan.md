# Plan: Site hardening — SEO URLs and browser security

Project: Unlocked Ventures

## Approach

1. Harden `getSiteURL()` to skip loopback origins in production and fall back to
   the canonical public domain (root cause: image build placeholder URL).
2. Add `src/middleware.ts` for www→apex redirect, HSTS on prod host, mild CSP
   on public routes, and admin `X-Robots-Tag`.
3. Add baseline headers in `next.config.ts` as a second layer.
4. Leave Dockerfile / Actions / nginx / DNS untouched; record operator follow-ups
   in audit.

## Verification

- Static review of URL helper behavior
- Confirm git diff excludes deploy packaging paths
- IDE lint on touched files

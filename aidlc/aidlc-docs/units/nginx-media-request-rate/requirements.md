# Requirements: Nginx media request rate

Project: Unlocked Ventures

## Functional requirements

- FR-1: GET and HEAD `/api/media/file/<filename>` must not use `limit_req zone=uv_general`.
  The media location sets its own zone at 10000r/s with burst 10000 so a parent
  `limit_req` cannot be inherited.
- FR-2: A single path segment is served with `alias` from `UV_MEDIA_DIR` when the
  file is readable. `403` and `404` fall back to `uv-backend.conf`.
- FR-3: Disk responses allow 1024 concurrent connections per IP. The Node fallback
  allows 128, uses `proxy_cache`, and does not consume `uv_conn`.
- FR-4: `uv_general` (10r/s, burst 20), `uv_admin` (2r/s), and `uv_login` (1r/s) stay
  unchanged for every other location.
- FR-5: Re-running the deploy nginx script replaces the marked media block once
  and does not duplicate it. Paths with an extra slash are not aliased.

## Content and compatibility

No Payload schema, slugs, or editor content change. Media files stay on the existing
bind mount and are still read by the app.

## Authorization and data protection

Public read of media files stays as it is (`Media` read access is already public).
This does not open admin, login, or contact-message writes. Only a single path
segment under `/api/media/file/` is read from disk. Deeper paths stay on the app.

## Quality requirements

- Media file rate is 10000 requests/second per IP with a burst of 10000, above a
  cold homepage (about 50 images) and a shared office NAT.
- Disk hits send `Cache-Control: public, max-age=3600, stale-while-revalidate=86400`.
  Proxied hits are cached for 10 minutes and sent with `max-age=600`.
- The general site rate limit remains the flood control for HTML and non-media APIs.
- A failed wire when the live site still has `limit_req zone=uv_general` must fail
  the script instead of reloading a config that still 503s images.

## Acceptance criteria

- AC-1: Given the zone file written by the deploy script, when nginx loads it, then
  `uv_media` is `rate=10000r/s` and `uv_general` is still `rate=10r/s`.
- AC-2: Given a site server that proxies `unlockedventures.com` through `uv-backend.conf`,
  when the script runs, then that server contains one flat-file alias for
  `/api/media/file/<filename>` ahead of `location /`, using `uv_media` and not `uv_general`.
- AC-3: Given the script runs twice, when the site is inspected, then the media
  location appears once.
- AC-4: Given `/admin` and the general `location /`, when the script finishes, then
  their `limit_req` lines are unchanged.

## Open questions

| ID  | Question | Answer or evidence | Status |
| --- | -------- | ------------------ | ------ |
| Q1  | Should the general 10r/s zone itself be raised? | No. That zone also covers HTML and non-media APIs. User asked for image request rate. | resolved |
| Q2  | What numeric rate is "as high as possible"? | 10000r/s and burst 10000 on `uv_media`, with disk sendfile. Omitting `limit_req` would inherit a server-level limit. 1024 concurrent disk connections per IP. | resolved |

## Assumptions

- The live site applies `limit_req zone=uv_general burst=20 nodelay` inside `location /`,
  as written by `automation/scripts/harden-vps-security.sh`. A more specific
  `location ^~ /api/media/file/` does not inherit that directive.
- Deploy IONOS runs `ensure-nginx-zero-downtime.sh` as root, so the site file is writable.

## Verification constraints

No application test suite covers host nginx. Verify with `bash -n` and a local Python
fixture of the site-edit logic. Do not claim a live reload or a production burst test
until the script has run on the VPS.

# Intent: Nginx media request rate

Project: Unlocked Ventures

- Status: active
- Ticket or issue: none
- Owner: user request (4 Dec 2026)

## Business goal

Homepage images are served from `/api/media/file/` through nginx to the Node app.
The edge applies `limit_req zone=uv_general` at 10 requests/second with burst 20,
so a cold page of about 50 images returns nginx 503 for the excess. Raise the
image request rate as high as this origin can allow.

## Users and stakeholders

- Public visitors, including clients whose browsers request every homepage image at once
- Operators: login and admin flood limits must stay as they are

## Scope

- Included: take `/api/media/file/<filename>` off the general 10r/s limit, send
  those files from disk, cache the Node fallback, enable HTTP/2 on the public
  TLS server, gzip SVG, prioritize the hero, lazy-load below-fold images, and
  retry a failed media image three times
- Excluded: changing `uv_admin` (2r/s) and `uv_login` (1r/s); raising `uv_general`
  for HTML and other API routes; recompressing PNG uploads; a CDN;
  production tag deploy (not requested)

## Affected areas

- `.github/scripts/ensure-nginx-zero-downtime.sh` (runs on every Deploy IONOS)
- `.github/scripts/prepare-data-dirs.sh` (restores the nginx read ACL after chmod 700)
- Public image markup and `src/components/site/media-load-recovery.tsx`

## Constraints

- Deploy packaging stays in `.github/scripts`.
- Do not wipe Postgres or media. Do not tag or push unless the user asks.
- Media directories stay mode 700. nginx gets read through an ACL, not world read.
- Podcast audio stays under `media/podcast-audio` and is not served by the flat-file location.

## Success criteria

- A burst of homepage `/api/media/file/<filename>` GETs is no longer rejected by `uv_general`.
- When the nginx user can read the file, the response is sendfile from disk.
- Admin and login locations keep their existing rate limits.

## Risks and open questions

- The site file lives on the VPS. This takes effect only after Deploy IONOS runs
  the script and `nginx -t` passes. It has not been deployed.
- If the on-disk name does not match the URL, nginx falls back to Node and caches
  that response for 10 minutes. Browser `Cache-Control` is one hour.

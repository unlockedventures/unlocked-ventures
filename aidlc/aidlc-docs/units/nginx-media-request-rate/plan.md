# Plan: Nginx media request rate

Project: Unlocked Ventures

## Approach

`/api/media/file/<filename>` is matched by `location /`, which uses `uv_general`
at 10r/s and `uv_conn` 20. A fast client finishes each of the six HTTP/1.1
connections quickly and trips that limit. nginx 503 is not retried by the browser.

Add a regex location for one path segment that aliases `UV_MEDIA_DIR/<filename>`.
The media tree is mode 700, so the deploy grants only the nginx user an ACL read
and re-applies it after `prepare-data-dirs.sh` chmod. `403`/`404` use a named
location that proxies through `uv-backend.conf` and `proxy_cache`. The media
zones live in `00-uv-media.conf`, which the hardener does not overwrite.

`limit_req zone=uv_media burst=10000 nodelay` is set inside the media locations
so a server-level limit is not inherited. Rate is 10000r/s.

## Affected files and design

| Area | Proposed change and paths |
| ---- | ------------------------- |
| Edge nginx | `.github/scripts/ensure-nginx-zero-downtime.sh`: write `00-uv-media.conf`, alias flat media files, cache the Node fallback |
| Disk ACL | `.github/scripts/prepare-data-dirs.sh`: after chmod 700, grant the nginx user `rX` on the media directory only |

## Content compatibility and rollout

No database or media migration. Existing rows and files stay. The location is
inserted only into server blocks that already proxy `unlockedventures.com` via
`uv-backend.conf`. Effect on the live edge waits for the next authorized
`prod-*` deploy, which runs this script and `nginx -s reload` after `nginx -t`.

## Generated outputs

- Payload schema changes: not required
- Admin import-map inputs: not required

## Failure handling and recovery

If the site still references `uv_general` and the media location cannot be written,
the script exits before reload. `nginx -t` still gates the reload, so a bad
location does not replace the running config. The previous site file remains in
`${site}.uv-zdt.bak` when this script creates that one-time backup.

## Verification strategy

- `bash -n` on the deploy script
- Python fixture: insert once, replace on second run, leave `location /` and `/admin` limits in place
- Live burst check is unverified until the script runs on the VPS

## Operations impact

No new secrets or environment variables. `uv_admin` and `uv_login` are unchanged.
Push, merge, and deploy are not part of this change.

## Related decisions and unresolved questions

The Node process and Postgres connection cap remain the throughput ceiling after
nginx stops returning 503 for image bursts. Cache headers and static file serving
are out of scope.

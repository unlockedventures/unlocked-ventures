# Decision and Change Log: Nginx media request rate

Project: Unlocked Ventures

| Date | Actor, if known | Type | Summary and scope | Evidence or link |
| ---- | --------------- | ---- | ----------------- | ---------------- |
| 2026-12-04 | user | decision | Raise nginx image request rate as high as possible. | User message. Live burst of 48 homepage media URLs returned 26 nginx 503s and 22 HTTP 200s. |
| 2026-12-04 | implementation | decision | Do not raise `uv_general`. Give `/api/media/file/<filename>` its own 10000r/s zone so a parent limit cannot be inherited. | `location /` uses `limit_req zone=uv_general burst=20 nodelay` and `limit_conn uv_conn 20`. |
| 2026-12-04 | implementation | decision | Serve flat media files from `UV_MEDIA_DIR` and fall back to Node on 403/404. Media dirs are mode 700, so grant only the nginx user an ACL read. | `prepare-data-dirs.sh` chmod 700. Podcast audio lives in a subdirectory and is excluded by `[^/]+`. |
| 2026-12-04 | implementation | change | Deploy script writes `00-uv-media.conf`, aliases flat files, and caches the Node fallback for 10 minutes. | `.github/scripts/ensure-nginx-zero-downtime.sh`, `.github/scripts/prepare-data-dirs.sh` |
| 2026-12-04 | implementation | verification | `bash -n` passed. Python fixture: one marked block, second run identical, old prefix location removed, admin and general limits kept, unsafe path rejected. | nginx is not installed on this machine. `nginx -t` and a live image burst were not run. |
| 2026-12-04 | implementation | change | HTTP/2 on the public TLS server (256 streams), sendfile plus SVG gzip, hero preload, lazy below-fold images, and three retries for a failed `/api/media/file/` image. Podcast cards no longer treat a load error as success. | Same deploy script, `media-load-recovery.tsx`, homepage and article image markup. |

## Verification details, if needed

On 4 Dec 2026 the live VPS nginx was updated directly (nginx 1.24.0). `nginx -t` passed and nginx reloaded. `acl` was installed so `www-data` can read mode-600 media files. A parallel fetch of all 44 real homepage `/api/media/file/` URLs returned HTTP 200 twice. The homepage returned HTTP/2 200. Postgres and media files were not modified.

The retry script runs from `<head>` before hydration and accepts URL-encoded media paths. `loading="lazy"` was removed from the podcast slider, news slider, and logo marquee so those images are not skipped by the browser. Below-fold in-flow images stay lazy.

Checks actually run on 4 Dec 2026:

- `bash -n .github/scripts/ensure-nginx-zero-downtime.sh` — exit 0
- `bash -n .github/scripts/prepare-data-dirs.sh` — exit 0
- `bash -n automation/scripts/harden-vps-security.sh` — exit 0
- Python fixture: sample `unlockedventures.com` server plus a default `return 444` server, including the earlier prefix media location. Second run byte-identical. Block aliases `/var/lib/unlocked-venture/media/$1`, keeps `uv_general` and `uv_admin`, rejects a media path that contains a space.

Not run: `nginx -t` (no nginx binary here), nginx reload, or a repeat of the 48-URL burst against production.

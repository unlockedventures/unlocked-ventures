# Decision and Change Log: Admin image size hints

Project: Unlocked Ventures

| Date | Actor, if known | Type | Summary and scope | Evidence or link |
| ---- | --------------- | ---- | ----------------- | ---------------- |
| 2026-12-08 | User | decision | Show upload sizes from the image size guide in brackets on upload labels; Trusted by = 165 × 41. | User request + "Unlocked Ventures Image size guide" PDF (2026-12-07) |
| 2026-12-08 | Claude Code | change | Added size brackets to 23 upload labels and a new label on About "how we work" icon across 14 schema files. | `git diff src/collections src/globals` |
| 2026-12-08 | Claude Code | verification | `pnpm exec tsc --noEmit`: edited files clean; pre-existing errors elsewhere remain. Admin UI not checked in a browser. | Command output |
| 2026-12-08 | User | change | Contact page card icon label set to `Icon (67 × 67)` instead of the guide's "2× typed size". | User request |

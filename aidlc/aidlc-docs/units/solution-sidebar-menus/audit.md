# Decision and Change Log: Solution sidebar menus

Project: Unlocked Ventures

| Date       | Actor       | Type         | Summary and scope | Evidence |
| ---------- | ----------- | ------------ | ----------------- | -------- |
| 2026-12-03 | User        | decision     | Production solution pages lost the sidebar after Header parents were renamed; user reproduced locally | Screenshots; local test |
| 2026-12-03 | User        | decision     | Implement "Level 2": editor-controlled sidebar menus by stable ID, also to allow Our Successes | User instruction "implement koro" |
| 2026-12-03 | Claude Code | decision     | Resolve IDs server-side from raw `navigation` so "Published in header" does not hide sidebar menus; fallback to parents linking `/solutions/` while unset | AGENTS.md header/homepage independence |
| 2026-12-03 | Claude Code | change       | Global, admin field, loader, query wiring, page view layout guard, RBAC, SQL, migration, generated outputs | tasks.md T1–T9 |
| 2026-12-03 | Claude Code | verification | tsc: only 20 pre-existing errors; Prettier clean; build/manual not run | tasks.md handoff |

# Requirements: Homepage section order

## Behavior

- Global `home-sections` (Homepage group) holds an array `sections` of `{ section, enabled }`.
- Payload's array UI provides drag-and-drop reordering; row labels show the section name.
- Each section may appear at most once (server-side validation).
- Frontend order = saved order; sections missing from the list are appended in default order
  (so future sections are not lost); disabled sections are not rendered.
- Hero is always first and not part of the list.
- Spacing (`flushTop`) is derived from the previously rendered section instead of hardcoded pairs,
  so the default order renders exactly as before.

## Acceptance criteria

- [x] (static) Never-saved global → homepage identical to the previous hardcoded order.
- [x] Reordered + saved → homepage follows the new order.
- [x] Disabled section → not rendered.
- [x] Duplicate section rows → save rejected with a message.
- [x] Public read allowed; update governed by RBAC (`home-sections` permission resource).

## Constraints

Additive SQL only (`scripts/ensure-home-sections.sql`), no destructive seeds.

## Open questions

None.

_Acceptance criteria are met in code and static checks; browser/admin behavior is not yet verified manually._

# Requirements: Solution sidebar menus

Project: Unlocked Ventures

## Functional requirements

- FR-1: Global `solution-sidebar` (Solutions admin group) with an ordered array of Header menu
  parents; each row stores the parent's navigation row ID chosen from a dropdown.
- FR-2: Solution pages show sidebar sections for the configured parents, in row order, using the
  parents' current label, groups and links. Missing IDs are skipped.
- FR-3: When no rows are configured, show every Header menu parent that has a `/solutions/` link,
  in Header menu order.
- FR-4: When there are no sidebar sections, the solution page uses a single-column layout.
- FR-5: The dropdown shows a removed parent as "Saved menu (unavailable)".

## Content and compatibility

Reads `navigation` only (including parents hidden from the header). No existing table changes;
new tables `solution_sidebar`, `solution_sidebar_menus`.

## Authorization and data protection

Public read like other page globals; editing gated by the RBAC resource `solution-sidebar`.
The menu catalog endpoint also admits readers of `solution-sidebar`.

## Acceptance criteria

- AC-1: Given Header parents renamed to "Advisory"/"Engineering" and no sidebar rows, the solution
  page shows both sections and the article in the right column.
- AC-2: Given rows Advisory, Engineering, Our Successes, the sidebar shows those three in order.
- AC-3: Given a row whose parent was deleted, that row is skipped and the page still renders.
- AC-4: Given no matching sections, the article spans the full width.

## Verification constraints

No automated tests requested. Run type generation, static checks, and report limitations.

# Audit: Homepage section order

- 2026-12-02: Feature started on branch `feature/home-section-order`. Decision: use a Payload array
  field (built-in drag-and-drop) in a new `home-sections` global; Hero pinned first; missing sections
  appended so the homepage never loses a section silently.
- 2026-12-02: Implemented global, resolver, dynamic view, query wiring, RBAC entry, additive SQL and
  migration; regenerated types and import map. Static checks recorded in tasks.md. Browser/admin
  verification and SQL-against-database not performed.
- 2026-12-02: Compatibility fix — `flushTop` now uses the exact original predecessor pairs
  (SA←Trusted by, DE←SA, Success stories←DE, Awards←Success stories) so spacing is identical to the
  old layout even when a section has no content. Rebuilt local Docker `app`; ensure-schema applied;
  `/` 200; `/api/site/home-sections` returned an editor-saved order (Strategic Advisory first),
  confirming admin save → site order end to end.
- 2026-12-02: UX — section select hidden in admin (`admin.hidden`, value still saved, no longer
  `required`); rows identified by the row label. Editors only drag and toggle “Show”. Rows with no
  section are ignored by the resolver. No database change. Types regenerated; local Docker rebuilt;
  `/` 200 and saved order preserved.
- 2026-12-10: Fix after editor reorder (branch `fix/home-section-spacing`). (1) Double desktop
  gap, e.g. Success stories → Latest news: `flushTop` applied only to fixed default-order pairs.
  Now any section after a white section drops its desktop top padding (after Trusted by, only
  Strategic Advisory, as before); Latest news gained `flushTop`. (2) Recent podcast + Locations
  adjacent blended into one grey block: a white band (`h-12 md:h-16 xl:h-[100px]`, same as section padding) is inserted between
  two grey sections. Default order renders as before. tsc + Prettier clean on
  `home-page-view.tsx`; visual check by user.
- 2026-12-10: User decision — grey-after-grey white band removed; adjacent grey sections render
  as before. Only the white-section double-gap fix remains on `fix/home-section-spacing`.
- 2026-12-10: Strategic Advisory after a white section other than Trusted by kept `xl:pt-16`,
  giving a 164px gap (e.g. Digital Engineering → Strategic Advisory). Added `afterBorder` prop:
  `flushTop` gives `xl:pt-16` only after Trusted by (border line), otherwise `xl:pt-0`. Default
  order unchanged. tsc clean on changed files; visual check by user.

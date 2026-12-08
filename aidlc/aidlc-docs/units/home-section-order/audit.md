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

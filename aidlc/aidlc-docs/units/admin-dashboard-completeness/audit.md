# Audit: Admin dashboard completeness

Project: Unlocked Ventures

## 2026-11-30

- User asked to bring missing dashboard items into this repo without risking
  deploy packaging.
- Findings from `unlocked-venture` develop review: missing collections in
  overview, label mismatches vs CMS plurals, commented-out nav sections,
  hard-coded `/admin` hrefs; `trusted-logos` intentionally excluded.
- Implementation started on admin dashboard files only.
- Shipped: shared `dashboard-collections.ts`; stats API/hook include
  `roles`, `case-studies`, `success-badges`, `solutions`; AdminHome labels
  aligned to CMS plurals; nav sections restored; hrefs use `config.routes.admin`.
- Left `trusted-logos` out of overview (still hidden from nav).
- Deploy packaging untouched. IDE lint clean; `tsc` not run (deps missing).

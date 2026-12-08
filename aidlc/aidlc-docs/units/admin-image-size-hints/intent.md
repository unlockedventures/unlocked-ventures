# Intent: Admin image size hints

Project: Unlocked Ventures

- Status: active (implemented; awaiting manual admin check)

## Business goal

Editors see the recommended upload size next to every image upload field in the Payload admin,
so they upload correctly sized images without opening a separate guide.

## Users and stakeholders

Content editors uploading images in Payload admin.

## Scope

- Included: upload field labels get the upload size from "Unlocked Ventures Image size guide"
  (2026-12-07) in brackets, e.g. `Logo (165 × 41)`. Trusted by logo uses 165 × 41 (user request).
- Excluded: image validation/resizing, fields not listed in the guide (About logos, podcast page
  logos/cover, Strategic Growth hidden photo, rich-text inline images), hidden fields.

## Affected areas

`src/collections/{TrustedLogos,Awards,CaseStudies,NewsPosts,PodcastEpisodes,Solutions}.ts`,
`src/globals/{Hero,StrategicAdvisory,DigitalEngineering,Locations,About,Contact,Footer,StrategicGrowth}.ts`.

## Constraints

Label-only change: field names, schema and stored content unchanged; no migration.

## Success criteria

- Each listed upload field shows its size in brackets in the admin label.

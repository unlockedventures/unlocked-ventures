# Requirements: Admin image size hints

## Behavior

Upload field labels append `(<upload size>)` from the size guide. Where one field feeds several
places, the largest size from the guide is shown.

## Acceptance criteria

- [x] Hero: Large photo (558 × 628), Smaller photo (694 × 474), Badge (268 × 268).
- [x] Trusted logos: Logo (165 × 41).
- [x] Strategic Advisory / Digital Engineering card icon: Enterprise 210 × 204, Early-stage 210 × 210.
- [x] Case studies picture: 2656 × 1494 (16:9) (largest use: detail page).
- [x] Awards logo: max 113 × 37.
- [x] Podcast episode upload image: 1920 × 1080 (16:9).
- [x] News and blogs picture 440 × 440, author photo 160 × 160.
- [x] Locations map 748 × 469.
- [x] About: team photo 3012 × 1120, experience badge 300 × 77, founder photo 1090 × 1254, how-we-work icon 90 × 90.
- [x] Solutions article image 2904 × 1348; related solution icons 165 × 42 (Solutions and Strategic Growth).
- [x] Contact illustration SVG; contact card icons 67 × 67 (user override).
- [x] Footer contact icons 48 × 48 or SVG; social icons 40px tall or SVG.

## Constraints

No schema/DB change. Generated types unaffected (labels only).

## Open questions

Awards: guide says "2× those numbers, 113x37 highest"; interpreted as max upload 113 × 37.

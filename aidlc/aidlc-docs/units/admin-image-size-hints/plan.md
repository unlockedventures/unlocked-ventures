# Plan: Admin image size hints

Project: Unlocked Ventures

## Approach

Edit the `label` of each upload field in place (add a label where missing). No shared helper:
each size is a one-off string, so inline labels stay simplest.

## Affected files

See intent.md.

## Verification

`pnpm exec tsc --noEmit` (static). Admin visual check is manual.

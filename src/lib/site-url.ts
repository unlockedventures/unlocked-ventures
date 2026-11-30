/**
 * Absolute public site origin for SEO (robots, sitemap, canonicals, OG).
 *
 * Unlocked Ventures is single-tenant on one public apex domain. Do not derive the
 * public origin from NEXT_PUBLIC_* — Docker/Next compile builds have repeatedly
 * inlined loopback placeholders into those values.
 */

/** Canonical marketing origin (apex). Keep in sync with live DNS / brand domain. */
export const PRODUCTION_SITE_URL = 'https://unlockedventures.com'

export function getSiteURL(): string {
  return PRODUCTION_SITE_URL
}

export function absoluteUrl(pathname: string): string {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`
  return `${getSiteURL()}${path === '/' ? '' : path}`
}

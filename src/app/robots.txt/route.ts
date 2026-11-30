import { PRODUCTION_SITE_URL } from '@/lib/site-url'

export const dynamic = 'force-static'

/**
 * Canonical /robots.txt body — apex Sitemap only.
 * Never derive origin from request Host or NEXT_PUBLIC_* bake placeholders.
 * Omit Host: (Yandex-only; Google/Bing flag it as an unrecognized directive).
 */
const ROBOTS_BODY = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /admin/',
  'Disallow: /api/',
  'Disallow: /studio',
  'Disallow: /studio/',
  '',
  `Sitemap: ${PRODUCTION_SITE_URL}/sitemap.xml`,
  '',
].join('\n')

export function GET() {
  if (/127\.0\.0\.1|localhost/i.test(ROBOTS_BODY) || !ROBOTS_BODY.includes(PRODUCTION_SITE_URL)) {
    return new Response('robots.txt origin misconfigured', { status: 500 })
  }

  return new Response(ROBOTS_BODY, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  })
}

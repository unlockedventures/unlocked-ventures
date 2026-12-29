import { getCaseStudySlugs } from '@/data/get-case-study'
import { getNewsPostSlugs } from '@/data/get-news-post'
import { getPodcastEpisodeSlugs } from '@/data/get-podcast-episode'
import { getSolutionSlugs } from '@/data/get-solution'
import { absoluteUrl, PRODUCTION_SITE_URL } from '@/lib/site-url'

export const dynamic = 'force-dynamic'

type ChangeFreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'

type Entry = {
  path: string
  changefreq: ChangeFreq
  priority: number
}

const STATIC_ROUTES: Entry[] = [
  { path: '/', changefreq: 'weekly', priority: 1 },
  { path: '/about', changefreq: 'monthly', priority: 0.8 },
  { path: '/contact', changefreq: 'monthly', priority: 0.7 },
  { path: '/podcast', changefreq: 'weekly', priority: 0.9 },
  { path: '/youtube', changefreq: 'weekly', priority: 0.8 },
  { path: '/linkedin', changefreq: 'weekly', priority: 0.8 },
  { path: '/insights', changefreq: 'weekly', priority: 0.8 },
  { path: '/our-successes', changefreq: 'weekly', priority: 0.8 },
]

/** Drop obvious non-marketing / QA episode slugs from the public sitemap. */
function isIndexablePodcastSlug(slug: string): boolean {
  return !/(?:^|-)(?:test|demo|sample|tmp)(?:-|$)/i.test(slug)
}

async function safeSlugs(loader: () => Promise<string[]>): Promise<string[]> {
  try {
    return await loader()
  } catch {
    return []
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function urlElement(loc: string, lastmod: string, changefreq: ChangeFreq, priority: number): string {
  return [
    '<url>',
    `<loc>${escapeXml(loc)}</loc>`,
    `<lastmod>${escapeXml(lastmod)}</lastmod>`,
    `<changefreq>${changefreq}</changefreq>`,
    `<priority>${priority.toFixed(1)}</priority>`,
    '</url>',
  ].join('')
}

/**
 * Serves /sitemap.xml with literal apex URLs — never derived from request Host
 * or NEXT_PUBLIC_* bake placeholders.
 */
export async function GET() {
  const lastmod = new Date().toISOString()

  const [solutionSlugs, newsSlugs, caseStudySlugs, podcastSlugs] = await Promise.all([
    safeSlugs(getSolutionSlugs),
    safeSlugs(getNewsPostSlugs),
    safeSlugs(getCaseStudySlugs),
    safeSlugs(getPodcastEpisodeSlugs),
  ])

  const entries: string[] = []

  for (const route of STATIC_ROUTES) {
    entries.push(urlElement(absoluteUrl(route.path), lastmod, route.changefreq, route.priority))
  }
  for (const slug of solutionSlugs) {
    entries.push(urlElement(absoluteUrl(`/solutions/${slug}`), lastmod, 'monthly', 0.7))
  }
  for (const slug of newsSlugs) {
    entries.push(urlElement(absoluteUrl(`/insights/${slug}`), lastmod, 'monthly', 0.6))
  }
  for (const slug of caseStudySlugs) {
    entries.push(urlElement(absoluteUrl(`/our-successes/${slug}`), lastmod, 'monthly', 0.6))
  }
  for (const slug of podcastSlugs.filter(isIndexablePodcastSlug)) {
    entries.push(urlElement(absoluteUrl(`/podcast/${slug}`), lastmod, 'weekly', 0.7))
  }

  // Guard: never emit loopback even if a helper regresses.
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`
  if (/127\.0\.0\.1|localhost/i.test(body) || !body.includes(PRODUCTION_SITE_URL)) {
    return new Response('Sitemap origin misconfigured', { status: 500 })
  }

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  })
}

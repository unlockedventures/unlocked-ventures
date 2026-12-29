export const linkedinPageDefaults = {
  metaTitle: 'LinkedIn',
  metaDescription:
    'Posts and updates from Unlocked Ventures on strategy, digital engineering and AI.',
  homeLabel: 'Home',
  homeHref: '/',
  currentLabel: 'LinkedIn',
  title: 'LinkedIn',
  description: 'News, ideas and updates from the Unlocked Ventures team.',
  authorLabel: 'Unlocked Ventures',
  readMoreLabel: 'Read more',
  readLessLabel: 'Show less',
  viewLabel: 'View on LinkedIn',
  seeMoreLabel: 'See more',
  emptyLabel: 'No posts yet.',
} as const

export type LinkedinPageCopy = { [K in keyof typeof linkedinPageDefaults]: string }

/** LinkedIn's own limit for the text of a post. */
export const LINKEDIN_TEXT_MAX = 3000
/** LinkedIn's own limit for a multi-image post. */
export const LINKEDIN_IMAGES_MAX = 20

export type LinkedinPostLink = { url: string; embedSrc: string }

const URN_TYPES = { activity: 'activity', share: 'share', ugcpost: 'ugcPost' } as const

/**
 * Reads a LinkedIn post address, or the iframe code from "Embed this post".
 * The returned address is rebuilt from the post ID, so tracking parameters are dropped.
 */
export function parseLinkedinPost(input: string): LinkedinPostLink | null {
  const address = input.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i)?.[1] ?? input.trim()

  let path: string
  try {
    const url = new URL(address)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (url.hostname !== 'linkedin.com' && !url.hostname.endsWith('.linkedin.com')) return null
    path = decodeURIComponent(url.pathname)
  } catch {
    return null
  }

  const match =
    path.match(/^\/(?:embed\/)?feed\/update\/urn:li:(activity|share|ugcPost):(\d+)\/?$/i) ??
    path.match(/^\/posts\/.*-(activity|share|ugcPost)-(\d+)(?:-[^/]*)?\/?$/i)
  if (!match) return null

  const urn = `urn:li:${URN_TYPES[match[1].toLowerCase() as keyof typeof URN_TYPES]}:${match[2]}`
  return {
    url: `https://www.linkedin.com/feed/update/${urn}/`,
    embedSrc: `https://www.linkedin.com/embed/feed/update/${urn}`,
  }
}

export function isWebAddress(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    return ['http:', 'https:'].includes(new URL(value.trim()).protocol)
  } catch {
    return false
  }
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Text shown to editors in the last week of a LinkedIn connection, and after it ends. */
export function connectionWarning(expiresAt: string, now = Date.now()): string | null {
  const left = new Date(expiresAt).getTime() - now
  if (left <= 0) return 'the connection has expired. Connect it again.'
  if (left > 7 * DAY_MS) return null
  const days = Math.ceil(left / DAY_MS)
  return `the connection ends in ${days} ${days === 1 ? 'day' : 'days'}. Connect it again.`
}

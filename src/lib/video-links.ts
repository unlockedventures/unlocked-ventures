import type { VideoLink } from '@/lib/media-embed'

export const youtubePageDefaults = {
  metaTitle: 'Videos',
  metaDescription: 'Watch videos from Unlocked Ventures on strategy, digital engineering and AI.',
  homeLabel: 'Home',
  homeHref: '/',
  currentLabel: 'YouTube',
  title: 'Videos',
  description: 'Talks, interviews and insights from the Unlocked Ventures team.',
  playLabel: 'Play video',
  closeLabel: 'Close video',
  seeMoreLabel: 'See more',
  emptyLabel: 'No videos yet.',
} as const

export type YoutubePageCopy = { [K in keyof typeof youtubePageDefaults]: string }

export function providerThumbnailUrl(link: VideoLink): string | undefined {
  if (link.provider === 'youtube') {
    return `https://i.ytimg.com/vi/${encodeURIComponent(link.id)}/hqdefault.jpg`
  }
  return undefined
}

type OEmbed = { title?: string; thumbnailUrl?: string }

const OEMBED_TIMEOUT_MS = 5000

export async function fetchOEmbed(url: string, link: VideoLink): Promise<OEmbed> {
  const endpoint =
    link.provider === 'youtube'
      ? 'https://www.youtube.com/oembed'
      : 'https://vimeo.com/api/oembed.json'
  const query = new URLSearchParams({ url: url.trim(), format: 'json' })

  try {
    const response = await fetch(`${endpoint}?${query}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(OEMBED_TIMEOUT_MS),
    })
    if (!response.ok) return {}
    const body = (await response.json()) as { title?: unknown; thumbnail_url?: unknown }
    return {
      title: typeof body.title === 'string' ? body.title.trim() : undefined,
      thumbnailUrl:
        typeof body.thumbnail_url === 'string' && body.thumbnail_url.startsWith('https://')
          ? body.thumbnail_url
          : undefined,
    }
  } catch {
    return {}
  }
}

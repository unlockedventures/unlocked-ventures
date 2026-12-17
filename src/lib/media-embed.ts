export type MediaEmbedKind = 'image' | 'youtube' | 'vimeo' | 'video' | 'unknown'

export function classifyMediaUrl(url: string): MediaEmbedKind {
  const trimmed = url.trim()
  if (!trimmed) return 'unknown'

  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
    const path = parsed.pathname.toLowerCase()

    if (
      host === 'youtu.be' ||
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      return 'youtube'
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      return 'vimeo'
    }
    if (/\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(path)) {
      return 'image'
    }
    if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(path)) {
      return 'video'
    }
  } catch {
    return 'unknown'
  }

  return 'unknown'
}

export type VideoProvider = 'youtube' | 'vimeo'

export type VideoLink = {
  provider: VideoProvider
  id: string

  hash?: string
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const YOUTUBE_PATH_PREFIXES = ['embed', 'shorts', 'live', 'v']

function parseUrl(url: string): URL | null {
  try {
    return new URL(url.trim())
  } catch {
    return null
  }
}

function youtubeId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^(www|m)\./, '').toLowerCase()
  const parts = parsed.pathname.split('/').filter(Boolean)
  let id = ''

  if (host === 'youtu.be') {
    id = parts[0] || ''
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = parsed.searchParams.get('v') || ''
    if (!id && YOUTUBE_PATH_PREFIXES.includes(parts[0] ?? '')) id = parts[1] || ''
  }

  return YOUTUBE_ID.test(id) ? id : null
}

function vimeoLink(parsed: URL): VideoLink | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null

  const parts = parsed.pathname.split('/').filter(Boolean)
  const index = parts.findIndex((part) => /^\d+$/.test(part))
  if (index < 0) return null

  const pathHash = parts[index + 1]
  const hash =
    parsed.searchParams.get('h') || (pathHash && /^[0-9a-f]+$/i.test(pathHash) ? pathHash : '')
  return { provider: 'vimeo', id: parts[index], ...(hash ? { hash } : {}) }
}

export function parseVideoLink(url: string): VideoLink | null {
  const parsed = parseUrl(url)
  if (!parsed) return null
  const id = youtubeId(parsed)
  if (id) return { provider: 'youtube', id }
  return vimeoLink(parsed)
}

export function videoEmbedSrc(link: VideoLink, options: { autoplay?: boolean } = {}): string {
  const params = new URLSearchParams()
  if (link.provider === 'youtube') {
    params.set('rel', '0')
    if (options.autoplay) params.set('autoplay', '1')
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.id)}?${params}`
  }
  if (link.hash) params.set('h', link.hash)
  params.set('dnt', '1')
  if (options.autoplay) params.set('autoplay', '1')
  return `https://player.vimeo.com/video/${encodeURIComponent(link.id)}?${params}`
}

export function youtubeEmbedSrc(url: string): string | null {
  const parsed = parseUrl(url)
  const id = parsed ? youtubeId(parsed) : null
  return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null
}

export function vimeoEmbedSrc(url: string): string | null {
  const parsed = parseUrl(url)
  const link = parsed ? vimeoLink(parsed) : null
  return link ? videoEmbedSrc(link) : null
}

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { parseVideoLink, videoEmbedSrc } from '@/lib/media-embed'
import { providerThumbnailUrl, youtubePageDefaults, type YoutubePageCopy } from '@/lib/video-links'

export type VideoCard = {
  id: string
  title: string
  description?: string
  provider: 'youtube' | 'vimeo'
  embedSrc: string
  imageSrc?: string
}

export type YoutubePageContent = YoutubePageCopy & { videos: VideoCard[] }

function mediaUrl(value: number | { url?: string | null } | null | undefined) {
  if (!value || typeof value === 'number' || !value.url) return undefined
  return value.url
}

function text(value: string | null | undefined, fallback: string) {
  return value?.trim() || fallback
}

export async function getYoutubePage(): Promise<YoutubePageContent> {
  const payload = await getPayload({ config: configPromise })
  const [doc, result] = await Promise.all([
    payload.findGlobal({ slug: 'youtube-page', depth: 0 }),
    payload.find({
      collection: 'videos',
      where: { published: { not_equals: false } },
      sort: '_order',
      limit: 200,
      depth: 1,
    }),
  ])

  const copy = Object.fromEntries(
    (Object.keys(youtubePageDefaults) as (keyof YoutubePageCopy)[]).map((key) => [
      key,
      text(doc[key], youtubePageDefaults[key]),
    ]),
  ) as YoutubePageCopy

  const videos = result.docs.flatMap((video): VideoCard[] => {
    const link = video.url ? parseVideoLink(video.url) : null
    if (!link || !video.title) return []
    return [
      {
        id: String(video.id),
        title: video.title,
        description: video.description?.trim() || undefined,
        provider: link.provider,
        embedSrc: videoEmbedSrc(link, { autoplay: true }),
        imageSrc: mediaUrl(video.thumbnail) || video.thumbnailUrl || providerThumbnailUrl(link),
      },
    ]
  })

  return { ...copy, videos }
}

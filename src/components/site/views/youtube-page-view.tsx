'use client'

import { VideoGallery, VideoGallerySkeleton } from '@/components/site/youtube/video-gallery'
import { useYoutubePage } from '@/hooks/queries/use-site-queries'

export function YoutubePageView() {
  const page = useYoutubePage()

  if (!page.data) return page.isPending ? <VideoGallerySkeleton /> : null

  return <VideoGallery content={page.data} />
}

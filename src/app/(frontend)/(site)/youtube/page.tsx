import type { Metadata } from 'next'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'

import { YoutubePageView } from '@/components/site/views/youtube-page-view'
import { getYoutubePage } from '@/data/get-youtube-page'
import { getQueryClient } from '@/lib/query/get-query-client'
import { prefetchSiteResources } from '@/lib/query/prefetch'
import { buildPageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const content = await getYoutubePage()
  return buildPageMetadata({
    title: content.metaTitle,
    description: content.metaDescription,
    path: '/youtube',
    tags: ['video', 'YouTube', 'Vimeo', 'strategy', 'AI'],
  })
}

export default async function Page() {
  const queryClient = getQueryClient()
  await prefetchSiteResources(queryClient, ['youtube-page'])

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <YoutubePageView />
    </HydrationBoundary>
  )
}

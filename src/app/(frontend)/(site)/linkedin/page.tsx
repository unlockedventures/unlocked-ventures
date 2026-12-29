import type { Metadata } from 'next'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'

import { LinkedinPageView } from '@/components/site/views/linkedin-page-view'
import { getLinkedinPage } from '@/data/get-linkedin-page'
import { getQueryClient } from '@/lib/query/get-query-client'
import { prefetchSiteResources } from '@/lib/query/prefetch'
import { buildPageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const content = await getLinkedinPage()
  return buildPageMetadata({
    title: content.metaTitle,
    description: content.metaDescription,
    path: '/linkedin',
    tags: ['LinkedIn', 'updates', 'strategy', 'AI'],
  })
}

export default async function Page() {
  const queryClient = getQueryClient()
  await prefetchSiteResources(queryClient, ['linkedin-page'])

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LinkedinPageView />
    </HydrationBoundary>
  )
}

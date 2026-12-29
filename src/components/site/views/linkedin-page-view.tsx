'use client'

import { PostList, PostListSkeleton } from '@/components/site/linkedin/post-list'
import { useLinkedinPage } from '@/hooks/queries/use-site-queries'

export function LinkedinPageView() {
  const page = useLinkedinPage()

  if (!page.data) return page.isPending ? <PostListSkeleton /> : null

  return <PostList content={page.data} />
}

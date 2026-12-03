'use client'

import { RelatedSolutionsSection } from '@/components/site/solutions/related-solutions-section'
import { SolutionArticle } from '@/components/site/solutions/solution-article'
import { SolutionSidebar } from '@/components/site/solutions/solution-sidebar'
import { TryingToBuildSection } from '@/components/site/solutions/trying-to-build-section'
import { SuccessStoriesSection } from '@/components/site/success-stories/success-stories-section'
import { useSolution, useSolutionSidebar } from '@/hooks/queries/use-site-queries'
import { cn } from '@/lib/utils'

export function SolutionPageView({ slug }: { slug: string }) {
  const page = useSolution(slug)
  const sidebar = useSolutionSidebar()
  const content = page.data

  if (!content) return null

  const activeHref = `/solutions/${content.slug}`
  const sidebarSections = sidebar.data ?? []
  const hasSidebar = sidebarSections.length > 0

  return (
    <div className="bg-white">
      <div
        className={cn(
          'mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-4 pt-6 pb-0 sm:gap-8 sm:px-6 sm:pt-8 md:gap-10 md:px-8 md:pt-10 xl:items-start xl:gap-12 xl:px-14 xl:pt-16',
          hasSidebar && 'xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]',
        )}
      >
        {hasSidebar ? <SolutionSidebar sections={sidebarSections} activeHref={activeHref} /> : null}

        <div className="min-w-0">
          <SolutionArticle {...content.article} />

          {content.successStories ? (
            <SuccessStoriesSection
              {...content.successStories}
              className="[&>div]:max-w-none [&>div]:px-0"
            />
          ) : null}

          <TryingToBuildSection {...content.cta} />

          {content.related.solutions.length ? (
            <RelatedSolutionsSection {...content.related} />
          ) : null}
        </div>
      </div>
    </div>
  )
}

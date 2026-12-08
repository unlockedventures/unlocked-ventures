'use client'

import { Fragment, type ReactNode } from 'react'

import { AwardsSection } from '@/components/site/awards/awards-section'
import { DigitalEngineeringSection } from '@/components/site/digital-engineering/digital-engineering-section'
import { HeroSection } from '@/components/site/hero/hero-section'
import { LatestNewsSection } from '@/components/site/latest-news/latest-news-section'
import { LocationsSection } from '@/components/site/locations/locations-section'
import {
  RecentPodcastSection,
  RecentPodcastSkeleton,
} from '@/components/site/recent-podcast/recent-podcast-section'
import { StrategicAdvisorySection } from '@/components/site/strategic-advisory/strategic-advisory-section'
import { SuccessStoriesSection } from '@/components/site/success-stories/success-stories-section'
import { TrustedBySection } from '@/components/site/trusted-by/trusted-by-section'
import {
  useAwards,
  useAwardsSection,
  useDigitalEngineering,
  useHero,
  useHomeSections,
  useLatestNews,
  useLocations,
  useRecentPodcast,
  useStrategicAdvisory,
  useSuccessStories,
  useTrustedBy,
} from '@/hooks/queries/use-site-queries'
import { defaultHomeSectionOrder, type HomeSectionKey } from '@/lib/home-sections'

const flushAfter: Partial<Record<HomeSectionKey, HomeSectionKey>> = {
  'strategic-advisory': 'trusted-by',
  'digital-engineering': 'strategic-advisory',
  'success-stories': 'digital-engineering',
  awards: 'success-stories',
}

type SectionRenderer = (flushTop: boolean) => ReactNode

export function HomePageView() {
  const hero = useHero()
  const homeSections = useHomeSections()
  const trustedBy = useTrustedBy()
  const strategicAdvisory = useStrategicAdvisory()
  const digitalEngineering = useDigitalEngineering()
  const successStories = useSuccessStories()
  const awards = useAwards()
  const awardsSection = useAwardsSection()
  const recentPodcast = useRecentPodcast()
  const latestNews = useLatestNews()
  const locations = useLocations()

  const renderers: Record<HomeSectionKey, SectionRenderer> = {
    'trusted-by': () => (trustedBy.data ? <TrustedBySection {...trustedBy.data} /> : null),
    'strategic-advisory': (flushTop) =>
      strategicAdvisory.data ? (
        <StrategicAdvisorySection {...strategicAdvisory.data} flushTop={flushTop} />
      ) : null,
    'digital-engineering': (flushTop) =>
      digitalEngineering.data ? (
        <DigitalEngineeringSection {...digitalEngineering.data} flushTop={flushTop} />
      ) : null,
    'success-stories': (flushTop) =>
      successStories.data ? (
        <SuccessStoriesSection {...successStories.data} flushTop={flushTop} />
      ) : null,
    awards: (flushTop) =>
      awardsSection.data ? (
        <AwardsSection
          title={awardsSection.data.title}
          awards={awards.data ?? []}
          flushTop={flushTop}
        />
      ) : null,
    'recent-podcast': () =>
      recentPodcast.isPending ? (
        <RecentPodcastSkeleton />
      ) : recentPodcast.data ? (
        <RecentPodcastSection {...recentPodcast.data} />
      ) : null,
    'latest-news': () => (latestNews.data ? <LatestNewsSection {...latestNews.data} /> : null),
    locations: () => (locations.data ? <LocationsSection {...locations.data} /> : null),
  }

  const order = homeSections.data ?? defaultHomeSectionOrder
  const rendered: ReactNode[] = []
  let previous: HomeSectionKey | null = null

  for (const key of order) {
    const node = renderers[key]?.(previous !== null && flushAfter[key] === previous)
    if (!node) continue
    rendered.push(<Fragment key={key}>{node}</Fragment>)
    previous = key
  }

  return (
    <>
      {hero.data ? <HeroSection {...hero.data} /> : null}
      {rendered}
    </>
  )
}

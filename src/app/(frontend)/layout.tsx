import type { Metadata } from 'next'
import React from 'react'
import { dmSans, helveticaNeueLtPro, inter } from './fonts'
import './globals.css'
import { AppProviders } from '@/components/providers/app-providers'
import { MediaLoadRecovery } from '@/components/site/media-load-recovery'
import { getSite } from '@/data/get-site'
import { buildPageMetadata } from '@/lib/seo'
import { getSiteURL } from '@/lib/site-url'

export async function generateMetadata(): Promise<Metadata> {
  // During Docker/image build there is no Postgres; fall back so prerender cannot crash.
  let site: Awaited<ReturnType<typeof getSite>> = null
  try {
    site = await getSite()
  } catch {
    site = null
  }
  const base = buildPageMetadata({
    title: site?.title,
    description: site?.description,
    path: '/',
    tags: ['home', 'financial consulting', 'technology acceleration'],
  })

  return {
    ...base,
    metadataBase: new URL(getSiteURL()),
    title: {
      default: site?.title || 'Unlocked Ventures',
      template: `%s | ${site?.title || 'Unlocked Ventures'}`,
    },
  }
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html
      lang="en"
      className={`${helveticaNeueLtPro.variable} ${dmSans.variable} ${inter.variable}`}
    >
      <head>
        <MediaLoadRecovery />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}

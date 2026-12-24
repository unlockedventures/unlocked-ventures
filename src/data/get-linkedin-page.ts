import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  isWebAddress,
  linkedinPageDefaults,
  parseLinkedinPost,
  type LinkedinPageCopy,
} from '@/lib/linkedin'

type Picture = { src: string; alt: string }

export type LinkedinCard =
  | { id: string; kind: 'embed'; title: string; embedSrc: string; linkedinUrl: string }
  | {
      id: string
      kind: 'written'
      text: string
      date?: { iso: string; label: string }
      images: Picture[]
      article?: { url: string; host: string; title: string; description?: string; image?: Picture }
      linkedinUrl?: string
    }

export type LinkedinPageContent = LinkedinPageCopy & { posts: LinkedinCard[] }

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'Asia/Dhaka',
})

function picture(
  value: number | { url?: string | null; alt?: string | null } | null | undefined,
): Picture | undefined {
  if (!value || typeof value === 'number' || !value.url) return undefined
  return { src: value.url, alt: value.alt ?? '' }
}

export async function getLinkedinPage(): Promise<LinkedinPageContent> {
  const payload = await getPayload({ config: configPromise })
  const [doc, result] = await Promise.all([
    payload.findGlobal({ slug: 'linkedin-page', depth: 0 }),
    payload.find({
      collection: 'linkedin-posts',
      where: { published: { not_equals: false } },
      sort: '-postedAt',
      limit: 200,
      depth: 1,
    }),
  ])

  const copy = Object.fromEntries(
    (Object.keys(linkedinPageDefaults) as (keyof LinkedinPageCopy)[]).map((key) => [
      key,
      doc[key]?.trim() || linkedinPageDefaults[key],
    ]),
  ) as LinkedinPageCopy

  const posts = result.docs.flatMap((post): LinkedinCard[] => {
    const id = String(post.id)
    const link = post.linkedinUrl ? parseLinkedinPost(post.linkedinUrl) : null

    if (post.kind === 'embed') {
      if (!link) return []
      return [
        {
          id,
          kind: 'embed',
          title: post.title || 'LinkedIn',
          embedSrc: link.embedSrc,
          linkedinUrl: link.url,
        },
      ]
    }

    const text = post.text?.trim()
    if (!text) return []
    const article =
      post.attachment === 'article' && isWebAddress(post.articleUrl) && post.articleTitle
        ? {
            url: post.articleUrl.trim(),
            host: new URL(post.articleUrl.trim()).hostname.replace(/^www\./, ''),
            title: post.articleTitle,
            description: post.articleDescription?.trim() || undefined,
            image: picture(post.articleImage),
          }
        : undefined

    return [
      {
        id,
        kind: 'written',
        text,
        date: post.postedAt
          ? { iso: post.postedAt, label: dateFormat.format(new Date(post.postedAt)) }
          : undefined,
        images:
          post.attachment === 'images'
            ? (post.images ?? []).flatMap((image) => picture(image) ?? [])
            : [],
        article,
        linkedinUrl: link?.url,
      },
    ]
  })

  return { ...copy, posts }
}

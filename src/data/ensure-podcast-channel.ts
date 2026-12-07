import type { Payload } from 'payload'

import { slugifyPodcastTitle } from '@/lib/podcast-slug'

async function findChannelId(
  payload: Payload,
  where: { title: { equals: string } } | { slug: { equals: string } },
): Promise<number | null> {
  const existing = await payload.find({
    collection: 'podcast-channels',
    where,
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const id = existing.docs[0]?.id
  return typeof id === 'number' ? id : null
}

/**
 * Find or create a podcast channel by title. An existing slug is reused even when
 * the stored title differs, so startup does not fail the unique slug check or
 * rewrite the saved channel. Used by seeds and migrations.
 */
export async function ensurePodcastChannel(payload: Payload, title: string): Promise<number> {
  const name = title.trim() || 'General'
  const slug = slugifyPodcastTitle(name) || 'general'

  const byTitle = await findChannelId(payload, { title: { equals: name } })
  if (byTitle) return byTitle

  const bySlug = await findChannelId(payload, { slug: { equals: slug } })
  if (bySlug) return bySlug

  try {
    const created = await payload.create({
      collection: 'podcast-channels',
      data: {
        title: name,
        slug,
        sortOrder: 0,
      },
      overrideAccess: true,
    })
    return created.id
  } catch (error) {
    const again = await findChannelId(payload, { slug: { equals: slug } })
    if (again) return again
    throw error
  }
}

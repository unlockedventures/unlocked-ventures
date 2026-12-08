import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  defaultHomeSectionOrder,
  resolveHomeSectionOrder,
  type HomeSectionKey,
} from '@/lib/home-sections'

export async function getHomeSections(): Promise<HomeSectionKey[]> {
  try {
    const payload = await getPayload({ config: configPromise })
    const doc = await payload.findGlobal({ slug: 'home-sections', depth: 0 })
    return resolveHomeSectionOrder(doc.sections)
  } catch (error) {
    console.error('getHomeSections: falling back to default order', error)
    return [...defaultHomeSectionOrder]
  }
}

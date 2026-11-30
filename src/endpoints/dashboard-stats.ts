import type { PayloadHandler } from 'payload'

import { hasPermission } from '@/access/rbac'
import { DASHBOARD_COLLECTION_SLUGS } from '@/admin/dashboard-collections'

export const dashboardStatsHandler: PayloadHandler = async (req) => {
  if (!req.user) return Response.json({ message: 'Unauthorized' }, { status: 401 })
  try {
    const readable: (typeof DASHBOARD_COLLECTION_SLUGS)[number][] = []
    for (const slug of DASHBOARD_COLLECTION_SLUGS) {
      if (await hasPermission(req, slug, 'read')) readable.push(slug)
    }
    const results = await Promise.all(
      readable.map(async (slug) => {
        const result = await req.payload.count({
          collection: slug,
          overrideAccess: false,
          req,
        })

        return [slug, result.totalDocs] as const
      }),
    )

    const stats = Object.fromEntries(results)

    return Response.json(stats)
  } catch (error) {
    req.payload.logger.error({
      err: error,
      msg: 'Failed to fetch dashboard statistics',
    })

    return Response.json({ message: 'Failed to fetch dashboard statistics' }, { status: 500 })
  }
}

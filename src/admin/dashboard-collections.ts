/** Collections counted on the admin Dashboard overview (excludes trusted-logos). */
export const DASHBOARD_COLLECTION_SLUGS = [
  'users',
  'roles',
  'media',
  'awards',
  'news-posts',
  'podcast-audio',
  'podcast-channels',
  'podcast-episodes',
  'case-studies',
  'success-badges',
  'solutions',
  'contact-messages',
] as const

export type DashboardCollectionSlug = (typeof DASHBOARD_COLLECTION_SLUGS)[number]

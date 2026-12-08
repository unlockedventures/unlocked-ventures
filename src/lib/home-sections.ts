export const homeSectionOptions = [
  { value: 'trusted-by', label: 'Trusted by (logos)' },
  { value: 'strategic-advisory', label: 'Strategic Advisory' },
  { value: 'digital-engineering', label: 'Digital Engineering' },
  { value: 'success-stories', label: 'Success stories' },
  { value: 'awards', label: 'Awards' },
  { value: 'recent-podcast', label: 'Recent podcast' },
  { value: 'latest-news', label: 'Latest news' },
  { value: 'locations', label: 'Locations' },
] as const

export type HomeSectionKey = (typeof homeSectionOptions)[number]['value']

export const defaultHomeSectionOrder: HomeSectionKey[] = homeSectionOptions.map(
  (option) => option.value,
)

export type HomeSectionRow = {
  section?: string | null
  enabled?: boolean | null
}

export function isHomeSectionKey(value: unknown): value is HomeSectionKey {
  return defaultHomeSectionOrder.includes(value as HomeSectionKey)
}

export function homeSectionLabel(value: unknown): string | undefined {
  return homeSectionOptions.find((option) => option.value === value)?.label
}

export function completeHomeSectionRows<T extends HomeSectionRow & { id?: string | null }>(
  rows: readonly T[] | null | undefined,
): (T | { id: string; section: HomeSectionKey; enabled: boolean })[] {
  const seen = new Set<HomeSectionKey>()
  const complete: (T | { id: string; section: HomeSectionKey; enabled: boolean })[] = []

  for (const row of rows ?? []) {
    if (!isHomeSectionKey(row.section) || seen.has(row.section)) continue
    seen.add(row.section)
    complete.push(row)
  }

  for (const key of defaultHomeSectionOrder) {
    if (!seen.has(key)) complete.push({ id: `home-section-${key}`, section: key, enabled: true })
  }

  return complete
}

export function resolveHomeSectionOrder(
  rows: readonly HomeSectionRow[] | null | undefined,
): HomeSectionKey[] {
  const seen = new Set<HomeSectionKey>()
  const order: HomeSectionKey[] = []

  for (const row of rows ?? []) {
    if (!isHomeSectionKey(row.section) || seen.has(row.section)) continue
    seen.add(row.section)
    if (row.enabled !== false) order.push(row.section)
  }

  for (const key of defaultHomeSectionOrder) {
    if (!seen.has(key)) order.push(key)
  }

  return order
}

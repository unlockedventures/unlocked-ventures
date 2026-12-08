import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { SolutionSidebarSection } from '@/components/site/solutions/solution-sidebar'
import type { NavGroup, NavLink } from '@/config/navigation'
import type { MenuParent } from '@/lib/home-menu-source'

function toSection(parent: MenuParent): SolutionSidebarSection | null {
  const groups = (parent.groups ?? []).flatMap((group): NavGroup[] => {
    const links = (group.links ?? []).flatMap((link): NavLink[] =>
      link.label && link.href
        ? [{ label: link.label, href: link.href, ...(link.external ? { external: true } : {}) }]
        : [],
    )
    return links.length ? [{ title: group.title || undefined, links }] : []
  })
  return parent.label && groups.length ? { label: parent.label, groups } : null
}

function linksToSolutions(parent: MenuParent) {
  return (parent.groups ?? []).some((group) =>
    (group.links ?? []).some((link) => link.href?.startsWith('/solutions/')),
  )
}

export async function getSolutionSidebar(): Promise<SolutionSidebarSection[]> {
  const payload = await getPayload({ config: configPromise })
  const [settings, navigation] = await Promise.all([
    payload.findGlobal({ slug: 'solution-sidebar' }),
    payload.findGlobal({ slug: 'navigation', depth: 0 }),
  ])

  const parents = navigation.items ?? []
  const sourceIds = (settings.menus ?? []).flatMap((row) => (row.source ? [row.source] : []))

  const chosen = sourceIds.length
    ? [...new Set(sourceIds)].flatMap((id) => {
        const parent = parents.find((item) => item.id === id)
        return parent ? [parent] : []
      })
    : parents.filter(linksToSolutions)

  return chosen.flatMap((parent) => {
    const section = toSection(parent)
    return section ? [section] : []
  })
}

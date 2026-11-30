'use client'

import { Gutter, Link, useAuth, useConfig } from '@payloadcms/ui'
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  Briefcase,
  Headphones,
  Image,
  Lightbulb,
  Mail,
  Mic,
  Newspaper,
  Radio,
  Shield,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { buildAdminNav, buildAdminSections, type AdminNavItem } from '@/admin/build-admin-sections'
import type { DashboardCollectionSlug } from '@/admin/dashboard-collections'
import { useDashboardStats, type DashboardStats } from '@/hooks/queries/use-dashboard-stats'

type AccessMap = Record<string, { read?: boolean } | undefined>

function canReadEntry(
  permissions: { collections?: AccessMap; globals?: AccessMap } | undefined,
  kind: 'collection' | 'global',
  slug: string,
) {
  if (!permissions) return false

  const access = (kind === 'collection' ? permissions.collections : permissions.globals)?.[slug]

  if (!access) return false

  if (access.read === undefined) return false

  return Boolean(access.read)
}

function AdminHomeLinks({ items, stats }: { items: AdminNavItem[]; stats?: DashboardStats }) {
  const links = items.filter((item) => item.kind === 'link')
  const groups = items.filter((item) => item.kind === 'group')

  return (
    <>
      {groups.map((group) => (
        <div key={group.label} className="uv-admin-home__page">
          <h3>{group.label}</h3>

          <AdminHomeLinks items={group.items} stats={stats} />
        </div>
      ))}

      {links.length > 0 && (
        <ul className="uv-admin-home__list">
          {links.map((item) => {
            const count = stats?.[item.link.slug as DashboardCollectionSlug]

            return (
              <li key={item.link.slug}>
                <Link className="uv-admin-home__card" href={item.link.href} prefetch={false}>
                  <strong>{item.link.label}</strong>

                  {item.link.description && <span>{item.link.description}</span>}

                  {count !== undefined && (
                    <span className="uv-admin-home__count">{count.toLocaleString()} entries</span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

type StatItem = {
  key: DashboardCollectionSlug
  icon: LucideIcon
  label: string
}

/** Labels match collection plural labels in `src/collections/*`. */
const statItems: StatItem[] = [
  { key: 'users', icon: Users, label: 'Portal users' },
  { key: 'roles', icon: Shield, label: 'Roles' },
  { key: 'media', icon: Image, label: 'All files' },
  { key: 'awards', icon: Award, label: 'Awards & Recognitions' },
  { key: 'news-posts', icon: Newspaper, label: 'News and blogs' },
  { key: 'podcast-audio', icon: Headphones, label: 'Podcast audio' },
  { key: 'podcast-channels', icon: Radio, label: 'Channels' },
  { key: 'podcast-episodes', icon: Mic, label: 'Episodes' },
  { key: 'case-studies', icon: Briefcase, label: 'Success Stories' },
  { key: 'success-badges', icon: BadgeCheck, label: 'Badges' },
  { key: 'solutions', icon: Lightbulb, label: 'Solutions' },
  { key: 'contact-messages', icon: Mail, label: 'Contact messages' },
]

export function AdminHome() {
  const { config } = useConfig()
  const { permissions } = useAuth()
  const adminRoute = config.routes.admin

  const { data: stats, isPending, isError, error, refetch } = useDashboardStats()

  const sections = buildAdminNav(
    buildAdminSections({
      adminRoute,
      collections: config.collections,
      globals: config.globals,
      canRead: (kind, slug) => canReadEntry(permissions, kind, slug),
    }),
  )

  const resolvedStats = !isPending && !isError ? stats : undefined

  return (
    <Gutter className="dashboard uv-admin-home">
      <header className="uv-admin-home__intro">
        <span className="uv-admin-home__eyebrow">Unlocked Ventures · Content studio</span>
        <h1>Dashboard</h1>
        <p>Manage your website content, media, and podcast episodes in one place.</p>
      </header>

      <section className="uv-dashboard-stats" aria-labelledby="dashboard-stats-heading">
        <h2 id="dashboard-stats-heading">Overview</h2>

        {isPending ? (
          <p role="status">Loading dashboard statistics...</p>
        ) : isError ? (
          <div role="alert">
            <p>Unable to load dashboard statistics.</p>

            <button type="button" onClick={() => refetch()}>
              Try again
            </button>

            {process.env.NODE_ENV === 'development' && <p>{error.message}</p>}
          </div>
        ) : (
          <ul className="uv-dashboard-stats__grid">
            {statItems
              .filter((item) => resolvedStats?.[item.key] !== undefined)
              .map((item) => {
                const count = resolvedStats?.[item.key]
                const Icon = item.icon

                return (
                  <li key={item.key} className="uv-dashboard-stats__item">
                    <Link
                      href={`${adminRoute}/collections/${item.key}`}
                      prefetch={false}
                      className="uv-dashboard-stats__card"
                    >
                      <span className="uv-dashboard-stats__card-top" aria-hidden="true">
                        <span className="uv-dashboard-stats__icon">
                          <Icon size={20} strokeWidth={1.6} />
                        </span>
                        <ArrowUpRight className="uv-dashboard-stats__arrow" size={18} />
                      </span>
                      <strong className="uv-dashboard-stats__label">{item.label}</strong>

                      <span className="uv-dashboard-stats__value">{count?.toLocaleString()}</span>

                      <span className="uv-dashboard-stats__description">Total entries</span>
                    </Link>
                  </li>
                )
              })}
          </ul>
        )}
      </section>

      {sections.map((section) => {
        if (section.kind === 'link') {
          const count = resolvedStats?.[section.link.slug as DashboardCollectionSlug]

          return (
            <ul key={section.link.slug} className="uv-admin-home__list">
              <li>
                <Link className="uv-admin-home__card" href={section.link.href} prefetch={false}>
                  <strong>{section.link.label}</strong>

                  {section.link.description && <span>{section.link.description}</span>}

                  {count !== undefined && (
                    <span className="uv-admin-home__count">{count.toLocaleString()} entries</span>
                  )}
                </Link>
              </li>
            </ul>
          )
        }

        return (
          <section
            key={section.label}
            className="uv-admin-home__group"
            aria-labelledby={`admin-group-${section.label}`}
          >
            <h2 id={`admin-group-${section.label}`}>{section.label}</h2>

            <div className="uv-admin-home__nested">
              <AdminHomeLinks items={section.items} stats={resolvedStats} />
            </div>
          </section>
        )
      })}
    </Gutter>
  )
}

import type { GlobalConfig } from 'payload'

import { adminGroups } from '@/admin/editor-guide'
import {
  completeHomeSectionRows,
  defaultHomeSectionOrder,
  homeSectionLabel,
  homeSectionOptions,
  type HomeSectionRow,
} from '@/lib/home-sections'

export const HomeSections: GlobalConfig = {
  slug: 'home-sections',
  label: 'Homepage section order',
  admin: {
    group: adminGroups.homepage,
    description:
      'Drag the rows to change the order of sections on the homepage. Open a row and untick “Show” to hide that section. The hero banner always stays at the top.',
    hideAPIURL: true,
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'sections',
      type: 'array',
      label: 'Sections',
      labels: { singular: 'Section', plural: 'Sections' },
      maxRows: homeSectionOptions.length,
      defaultValue: defaultHomeSectionOrder.map((section) => ({ section, enabled: true })),
      hooks: {
        afterRead: [({ value }) => completeHomeSectionRows(Array.isArray(value) ? value : [])],
      },
      admin: {
        initCollapsed: true,
        components: {
          RowLabel: '@/components/admin/home-section-row-label#HomeSectionRowLabel',
        },
      },
      validate: (value: unknown) => {
        const rows = Array.isArray(value) ? (value as HomeSectionRow[]) : []
        const seen = new Set<string>()
        for (const row of rows) {
          if (!row?.section) continue
          if (seen.has(row.section)) {
            return `“${homeSectionLabel(row.section) ?? row.section}” is listed more than once.`
          }
          seen.add(row.section)
        }
        return true
      },
      fields: [
        {
          name: 'section',
          type: 'select',
          label: 'Section',
          options: homeSectionOptions.map(({ value, label }) => ({ value, label })),
          admin: { hidden: true },
        },
        {
          name: 'enabled',
          type: 'checkbox',
          label: 'Show this section on the homepage',
          defaultValue: true,
        },
      ],
    },
  ],
}

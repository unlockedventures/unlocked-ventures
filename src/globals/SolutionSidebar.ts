import type { GlobalConfig } from 'payload'

import { adminGroups } from '@/admin/editor-guide'

export const SolutionSidebar: GlobalConfig = {
  slug: 'solution-sidebar',
  label: 'Solution page sidebar',
  admin: {
    group: adminGroups.solutions,
    description:
      'Choose which Header menus appear in the left sidebar of solution pages, and drag to set their order. While this list is empty, menus that link to solution pages are shown.',
    hideAPIURL: true,
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'menus',
      type: 'array',
      label: 'Sidebar menus',
      labels: { singular: 'Menu', plural: 'Menus' },
      fields: [
        {
          name: 'source',
          type: 'text',
          label: 'Header menu',
          required: true,
          admin: {
            components: {
              Field: '@/components/admin/menu-parent-select-field#MenuParentSelectField',
            },
          },
        },
      ],
    },
  ],
}

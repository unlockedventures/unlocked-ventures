import type { GlobalConfig } from 'payload'

import { adminGroups } from '@/admin/editor-guide'
import { seoFields } from '@/admin/editor-fields'
import { linkedinPageDefaults as d } from '@/lib/linkedin'

export const LinkedinPage: GlobalConfig = {
  slug: 'linkedin-page',
  label: 'LinkedIn page',
  admin: {
    group: adminGroups.pages,
    description:
      'Heading and labels for /linkedin. Add the posts in LinkedIn posts. To show the page in the menu, add a LinkedIn item linking to /linkedin in Header menu.',
    hideAPIURL: true,
  },
  access: {
    read: () => true,
  },
  fields: [
    ...seoFields(),
    { name: 'homeLabel', type: 'text', defaultValue: d.homeLabel },
    { name: 'homeHref', type: 'text', defaultValue: d.homeHref },
    {
      name: 'currentLabel',
      type: 'text',
      label: 'Current page name',
      defaultValue: d.currentLabel,
    },
    { name: 'title', type: 'text', label: 'Heading', defaultValue: d.title },
    { name: 'description', type: 'textarea', defaultValue: d.description },
    {
      name: 'authorLabel',
      type: 'text',
      label: 'Name shown on posts',
      defaultValue: d.authorLabel,
    },
    { name: 'readMoreLabel', type: 'text', defaultValue: d.readMoreLabel },
    { name: 'readLessLabel', type: 'text', defaultValue: d.readLessLabel },
    { name: 'viewLabel', type: 'text', label: 'LinkedIn link label', defaultValue: d.viewLabel },
    { name: 'seeMoreLabel', type: 'text', label: 'More posts label', defaultValue: d.seeMoreLabel },
    { name: 'emptyLabel', type: 'text', defaultValue: d.emptyLabel },
  ],
}

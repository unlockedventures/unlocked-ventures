import type { GlobalConfig } from 'payload'

import { adminGroups } from '@/admin/editor-guide'
import { seoFields } from '@/admin/editor-fields'
import { youtubePageDefaults as d } from '@/lib/video-links'

export const YoutubePage: GlobalConfig = {
  slug: 'youtube-page',
  label: 'YouTube page',
  admin: {
    group: adminGroups.pages,
    description:
      'Heading and labels for /youtube. Add the videos in Videos. To show the page in the menu, add a YouTube item linking to /youtube in Header menu.',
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
      name: 'playLabel',
      type: 'text',
      label: 'Play button label',
      defaultValue: d.playLabel,
      admin: { description: 'Read out by screen readers on each video card.' },
    },
    { name: 'closeLabel', type: 'text', label: 'Close button label', defaultValue: d.closeLabel },
    { name: 'seeMoreLabel', type: 'text', defaultValue: d.seeMoreLabel },
    { name: 'emptyLabel', type: 'text', defaultValue: d.emptyLabel },
  ],
}

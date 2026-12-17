import { ValidationError, type CollectionConfig } from 'payload'

import { adminGroups } from '@/admin/editor-guide'
import { parseVideoLink } from '@/lib/media-embed'
import { fetchOEmbed } from '@/lib/video-links'

const LINK_ERROR =
  'Paste a YouTube or Vimeo video link, for example https://www.youtube.com/watch?v=… or https://vimeo.com/123456789'

export const Videos: CollectionConfig = {
  slug: 'videos',
  labels: {
    singular: 'Video',
    plural: 'Videos',
  },
  admin: {
    group: adminGroups.videos,
    description:
      'YouTube and Vimeo videos shown on /youtube. Paste a link and save — the title fills in by itself when left empty. Drag rows to change the order on the site. Untick Published to hide a video.',
    hideAPIURL: true,
    useAsTitle: 'title',
    defaultColumns: ['title', 'provider', 'published'],
  },
  custom: {
    publicReadWhere: { published: { not_equals: false } },
  },
  orderable: true,
  hooks: {
    beforeChange: [
      async ({ data, originalDoc }) => {
        const url = typeof data.url === 'string' ? data.url.trim() : originalDoc?.url
        const link = typeof url === 'string' ? parseVideoLink(url) : null
        if (!url || !link) {
          throw new ValidationError({ errors: [{ path: 'url', message: LINK_ERROR }] })
        }

        const linkChanged = url !== originalDoc?.url
        data.url = url
        data.provider = link.provider
        data.videoId = link.id
        if (linkChanged) data.thumbnailUrl = null

        let title = String(data.title ?? originalDoc?.title ?? '').trim()
        const needsThumbnail =
          link.provider === 'vimeo' && (linkChanged || !originalDoc?.thumbnailUrl)
        if (!title || needsThumbnail) {
          const oembed = await fetchOEmbed(url, link)
          if (!title && oembed.title) title = oembed.title
          if (needsThumbnail && oembed.thumbnailUrl) data.thumbnailUrl = oembed.thumbnailUrl
        }
        data.title = title
        if (!title) {
          throw new ValidationError({
            errors: [
              {
                path: 'title',
                message: 'The title could not be read from the video. Type a title and save again.',
              },
            ],
          })
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'url',
      type: 'text',
      label: 'Video link',
      required: true,
      validate: (value: unknown) =>
        typeof value === 'string' && parseVideoLink(value) ? true : LINK_ERROR,
      admin: {
        description:
          'A YouTube or Vimeo address. Copy it from the browser bar or the Share button.',
      },
    },
    {
      name: 'title',
      type: 'text',
      admin: {
        description: 'Leave empty to use the title from YouTube or Vimeo.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      admin: { description: 'Optional. A short line under the title.', rows: 3 },
    },
    {
      name: 'thumbnail',
      type: 'upload',
      label: 'Picture (1280 × 720)',
      relationTo: 'media',
      admin: {
        description: 'Optional. Replaces the picture from YouTube or Vimeo on the video card.',
      },
    },
    {
      name: 'published',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Untick to hide this video on the site.' },
    },
    {
      name: 'provider',
      type: 'select',
      options: [
        { label: 'YouTube', value: 'youtube' },
        { label: 'Vimeo', value: 'vimeo' },
      ],
      admin: { position: 'sidebar', readOnly: true, description: 'Set from the link.' },
    },
    {
      name: 'videoId',
      type: 'text',
      label: 'Video ID',
      admin: { position: 'sidebar', readOnly: true, description: 'Set from the link.' },
    },
    {
      name: 'thumbnailUrl',
      type: 'text',
      admin: { hidden: true },
    },
  ],
}

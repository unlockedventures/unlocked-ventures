import type { CollectionConfig } from 'payload'

import { adminGroups } from '@/admin/editor-guide'
import {
  isWebAddress,
  LINKEDIN_IMAGES_MAX,
  LINKEDIN_TEXT_MAX,
  parseLinkedinPost,
} from '@/lib/linkedin'
import { sharePost, takeShareRequest } from '@/linkedin/share'

const LINK_ERROR =
  'Paste the address of a LinkedIn post, for example https://www.linkedin.com/posts/…-activity-7123456789012345678-abcd'
const SHORT_LINK_ERROR =
  'A short lnkd.in link does not name the post. Open it in a browser, then copy the full linkedin.com address from the address bar.'

/** True for a LinkedIn short link (lnkd.in), which the app's Copy link gives. */
function isShortLink(address: string) {
  try {
    const host = new URL(address).hostname
    return host === 'lnkd.in' || host.endsWith('.lnkd.in')
  } catch {
    return false
  }
}

type PostData = { kind?: string | null; attachment?: string | null }
type FieldArgs = { siblingData: unknown }

const isWritten = (data: unknown) => (data as PostData | undefined)?.kind !== 'embed'
const hasAttachment = (data: unknown, attachment: 'images' | 'article') =>
  isWritten(data) && (data as PostData | undefined)?.attachment === attachment

function firstWords(text: string) {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > 80 ? `${line.slice(0, 79).trimEnd()}…` : line
}

export const LinkedinPosts: CollectionConfig = {
  slug: 'linkedin-posts',
  labels: {
    singular: 'LinkedIn post',
    plural: 'LinkedIn posts',
  },
  admin: {
    group: adminGroups.linkedin,
    description:
      'Posts shown on /linkedin, newest first. Save puts a post on the site only; Save and post also sends it to LinkedIn. Untick Published to hide a post on the site.',
    hideAPIURL: true,
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'postedAt', 'published'],
  },
  custom: {
    publicReadWhere: { published: { not_equals: false } },
  },
  defaultSort: '-postedAt',
  hooks: {
    beforeChange: [
      takeShareRequest,
      ({ data, originalDoc }) => {
        const post = { ...originalDoc, ...data }

        const link = post.linkedinUrl ? parseLinkedinPost(post.linkedinUrl) : null
        data.linkedinUrl = link?.url ?? null
        if (!post.postedAt) data.postedAt = new Date().toISOString()
        if (!post.title?.trim()) {
          data.title = (isWritten(post) && firstWords(post.text ?? '')) || 'Post from LinkedIn'
        }

        return data
      },
    ],
    afterChange: [sharePost],
  },
  fields: [
    {
      name: 'kind',
      type: 'radio',
      label: 'What do you want to add?',
      required: true,
      defaultValue: 'written',
      options: [
        { label: 'Write a post', value: 'written' },
        { label: 'Show a post that is already on LinkedIn', value: 'embed' },
      ],
    },
    {
      name: 'text',
      type: 'textarea',
      label: 'Post text',
      maxLength: LINKEDIN_TEXT_MAX,
      validate: (value: unknown, { siblingData }: FieldArgs) => {
        if (!isWritten(siblingData)) return true
        const text = typeof value === 'string' ? value : ''
        if (!text.trim()) return 'Write the text of the post.'
        return text.length <= LINKEDIN_TEXT_MAX || `Use at most ${LINKEDIN_TEXT_MAX} characters.`
      },
      admin: {
        condition: (_, siblingData) => isWritten(siblingData),
        description: `Up to ${LINKEDIN_TEXT_MAX} characters, the same limit as LinkedIn. Line breaks are kept.`,
        rows: 8,
      },
    },
    {
      name: 'attachment',
      type: 'select',
      label: 'Add to the post',
      defaultValue: 'none',
      options: [
        { label: 'Nothing', value: 'none' },
        { label: 'Images', value: 'images' },
        { label: 'Article link', value: 'article' },
      ],
      admin: { condition: (_, siblingData) => isWritten(siblingData) },
    },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: LINKEDIN_IMAGES_MAX,
      filterOptions: { mimeType: { contains: 'image' } },
      validate: (value: unknown, { siblingData }: FieldArgs) => {
        if (!hasAttachment(siblingData, 'images')) return true
        const count = Array.isArray(value) ? value.length : 0
        if (!count) return 'Add at least one image.'
        return count <= LINKEDIN_IMAGES_MAX || `Use at most ${LINKEDIN_IMAGES_MAX} images.`
      },
      admin: {
        condition: (_, siblingData) => hasAttachment(siblingData, 'images'),
        description: `Up to ${LINKEDIN_IMAGES_MAX} images. Drag to change the order.`,
      },
    },
    {
      name: 'articleUrl',
      type: 'text',
      label: 'Article address',
      validate: (value: unknown, { siblingData }: FieldArgs) =>
        !hasAttachment(siblingData, 'article') ||
        isWebAddress(value) ||
        'Enter a full address starting with https://',
      admin: { condition: (_, siblingData) => hasAttachment(siblingData, 'article') },
    },
    {
      name: 'articleTitle',
      type: 'text',
      validate: (value: unknown, { siblingData }: FieldArgs) =>
        !hasAttachment(siblingData, 'article') ||
        (typeof value === 'string' && value.trim() !== '') ||
        'Enter the article title.',
      admin: { condition: (_, siblingData) => hasAttachment(siblingData, 'article') },
    },
    {
      name: 'articleDescription',
      type: 'textarea',
      admin: {
        condition: (_, siblingData) => hasAttachment(siblingData, 'article'),
        description: 'Optional. A short line under the article title.',
        rows: 2,
      },
    },
    {
      name: 'articleImage',
      type: 'upload',
      label: 'Article picture (1200 × 627)',
      relationTo: 'media',
      filterOptions: { mimeType: { contains: 'image' } },
      admin: {
        condition: (_, siblingData) => hasAttachment(siblingData, 'article'),
        description: 'Optional.',
      },
    },
    {
      name: 'linkedinShare',
      type: 'ui',
      admin: {
        condition: (_, siblingData) => isWritten(siblingData),
        components: { Field: '@/components/admin/linkedin-share-field#LinkedinShareField' },
      },
    },
    {
      // Carries a send request from the panel above to the hooks; never stored.
      name: 'share',
      type: 'json',
      virtual: true,
      admin: { hidden: true, disableBulkEdit: true, disableListColumn: true },
    },
    {
      name: 'linkedinUrl',
      type: 'text',
      label: 'LinkedIn post address',
      validate: (value: unknown, { siblingData }: FieldArgs) => {
        const address = typeof value === 'string' ? value.trim() : ''
        if (!address && isWritten(siblingData)) return true
        if (parseLinkedinPost(address)) return true
        return isShortLink(address) ? SHORT_LINK_ERROR : LINK_ERROR
      },
      admin: {
        description:
          'On LinkedIn, open the ••• menu on the post and choose Copy link to post. A short lnkd.in link from the mobile app does not work: open it in a browser and copy the full linkedin.com address. Needed to show a post that is already on LinkedIn, which must be visible to anyone. For a post written here it adds a View on LinkedIn link, and is filled in when the post is sent to Anyone.',
      },
    },
    {
      name: 'title',
      type: 'text',
      label: 'Name in this list',
      admin: {
        position: 'sidebar',
        description: 'Not shown on the site. Leave empty to use the first words of the post.',
      },
    },
    {
      name: 'postedAt',
      type: 'date',
      label: 'Post date',
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        position: 'sidebar',
        description: 'Sets the order on the site. It does not schedule the post.',
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'published',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Untick to hide this post on the site.' },
    },
  ],
}

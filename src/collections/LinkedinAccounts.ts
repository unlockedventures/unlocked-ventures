import type { Access, CollectionConfig } from 'payload'

import { hasPermission, resolvePrincipal } from '@/access/rbac'
import { adminGroups } from '@/admin/editor-guide'

const ownAccounts: Access = async ({ req }) => {
  const principal = await resolvePrincipal(req)
  if (!principal) return false
  if (principal.user.isSuperAdmin) return true
  if (!(await hasPermission(req, 'linkedin-posts', 'read'))) return false
  return { owner: { equals: principal.user.id } }
}

export const LinkedinAccounts: CollectionConfig = {
  slug: 'linkedin-accounts',
  labels: { singular: 'LinkedIn account', plural: 'LinkedIn accounts' },
  admin: {
    group: adminGroups.linkedin,
    description:
      'LinkedIn profiles that posts can be sent to. Only the person who connected a profile can post to it. Delete a row to disconnect it.',
    hideAPIURL: true,
    useAsTitle: 'name',
    defaultColumns: ['name', 'owner', 'expiresAt'],
    components: {
      beforeListTable: ['@/components/admin/linkedin-connect#LinkedinConnect'],
    },
  },
  access: {
    read: ownAccounts,
    create: () => false,
    update: () => false,
    delete: ownAccounts,
  },
  disableDuplicate: true,
  lockDocuments: false,
  fields: [
    { name: 'name', type: 'text', label: 'LinkedIn name', required: true },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      label: 'Connected by',
      index: true,
    },
    {
      name: 'expiresAt',
      type: 'date',
      label: 'Connect again before',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'memberId',
      type: 'text',
      required: true,
      unique: true,
      hidden: true,
      access: { read: () => false },
    },
    {
      name: 'accessToken',
      type: 'textarea',
      required: true,
      hidden: true,
      access: { read: () => false },
    },
  ],
}

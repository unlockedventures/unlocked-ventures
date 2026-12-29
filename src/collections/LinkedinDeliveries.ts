import type { CollectionConfig } from 'payload'

export const LinkedinDeliveries: CollectionConfig = {
  slug: 'linkedin-deliveries',
  admin: { hidden: true },

  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  lockDocuments: false,
  fields: [
    { name: 'key', type: 'text', required: true, unique: true },
    { name: 'post', type: 'relationship', relationTo: 'linkedin-posts', index: true },
    { name: 'memberId', type: 'text', required: true },
    { name: 'accountName', type: 'text', required: true },
    { name: 'attempt', type: 'number', required: true },
    {
      name: 'visibility',
      type: 'select',
      required: true,
      options: ['PUBLIC', 'CONNECTIONS'],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      options: ['sending', 'published', 'failed', 'check'],
    },
    { name: 'urn', type: 'text' },
    { name: 'error', type: 'text' },
  ],
}

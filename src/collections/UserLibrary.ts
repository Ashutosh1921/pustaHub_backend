import type { CollectionConfig } from 'payload'

export const UserLibrary: CollectionConfig = {
  slug: 'user-library',
  admin: {
    useAsTitle: 'book',
    defaultColumns: ['user', 'book', 'order', 'status', 'grantedAt'],
  },
  access: {
    read: () => true,
    create: () => true,
    update: ({ req: { user } }) => {
      const currentUser = user as any
      return currentUser?.role === 'admin'
    },
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'book',
      type: 'relationship',
      relationTo: 'books',
      required: true,
    },
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'ACTIVE',
      options: [
        { label: 'Active', value: 'ACTIVE' },
        { label: 'Expired', value: 'EXPIRED' },
      ],
    },
    {
      name: 'grantedAt',
      type: 'date',
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: 'expiresAt',
      type: 'date',
    },
  ],
}

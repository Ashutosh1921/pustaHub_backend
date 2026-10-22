import type { CollectionConfig } from 'payload'

export const ReadingProgress: CollectionConfig = {
  slug: 'reading-progress',
  access: {
    read: ({ req: { user } }) => ({ user: { equals: user?.id } }),
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => ({ user: { equals: user?.id } }),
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
      name: 'lastPage',
      type: 'number',
      defaultValue: 1,
    },
    {
      name: 'bookmarks',
      type: 'array',
      fields: [
        { name: 'pageNumber', type: 'number' },
      ],
    },
  ],
}

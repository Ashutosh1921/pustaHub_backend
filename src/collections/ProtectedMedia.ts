import type { CollectionConfig } from 'payload'

export const ProtectedMedia: CollectionConfig = {
  slug: 'protected-media',
  upload: {
    staticDir: '../protected-storage',
    mimeTypes: ['application/pdf'],
  },
  access: {
    read: async ({ req }) => {
      const user = req.user as any
      if (!user) return false
      if (user.role === 'admin' || user.role === 'astrologer') return true

      const hasPurchasedBook = await req.payload.find({
        collection: 'orders',
        where: {
          and: [
            { user: { equals: user.id } },
            { paymentStatus: { equals: 'SUCCESS' } },
          ],
        },
      })

      return hasPurchasedBook.totalDocs > 0
    },
  },
  fields: [
    {
      name: 'watermarkNote',
      type: 'text',
      admin: { readOnly: true },
    },
  ],
}

import type { CollectionConfig } from 'payload'

export const Bundles: CollectionConfig = {
  slug: 'bundles',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'bundlePrice', 'originalPrice', 'isActive', 'isFeatured', 'createdAt'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      const currentUser = user as any
      return currentUser?.role === 'admin' || currentUser?.role === 'astrologer'
    },
    update: ({ req: { user } }) => {
      const currentUser = user as any
      return currentUser?.role === 'admin' || currentUser?.role === 'astrologer'
    },
    delete: ({ req: { user } }) => {
      const currentUser = user as any
      return currentUser?.role === 'admin' || currentUser?.role === 'astrologer'
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Bundle / Series Title',
      admin: {
        description: 'e.g. Complete Vedic Astrologer’s Master Collection',
      },
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      label: 'URL / Reference Slug',
      admin: {
        description: 'e.g. vedic-astrology-master-collection',
      },
    },
    {
      name: 'tagline',
      type: 'text',
      label: 'Promotional Tagline / Badge',
      admin: {
        description: 'e.g. Complete 3-Volume Sacred Trilogy — Save 26%',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Bundle Description',
      admin: {
        description: 'Full overview of what this collection covers',
      },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Bundle Cover / Banner Image',
    },
    {
      name: 'books',
      type: 'relationship',
      relationTo: 'books',
      hasMany: true,
      required: true,
      label: 'Included Books in this Bundle',
      admin: {
        description: 'Select the 3, 4, or 5 books that will be unlocked upon purchasing this bundle',
      },
    },
    {
      name: 'bundlePrice',
      type: 'number',
      required: true,
      label: 'Discounted Bundle Price (INR)',
      admin: {
        description: 'Total price customer pays for the entire bundle in ₹',
      },
    },
    {
      name: 'originalPrice',
      type: 'number',
      label: 'Regular Price (INR)',
      admin: {
        description: 'Total sum of individual book prices for strikethrough (e.g. ₹4076)',
      },
    },
    {
      name: 'discountPercentage',
      type: 'number',
      defaultValue: 35,
      label: 'Discount Percentage (%)',
      admin: {
        description: 'Percentage discount applied to remaining books when user completes series (e.g. 35%).',
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      label: 'Active & Display in App',
    },
    {
      name: 'isFeatured',
      type: 'checkbox',
      defaultValue: false,
      label: 'Featured Bundle (Show on Home & Explore top)',
    },
  ],
}

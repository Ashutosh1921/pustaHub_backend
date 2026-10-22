import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 7200 * 12 * 7,
    verify: false,
  },
  admin: {
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'email', 'phone', 'role'],
  },
  access: {
    create: ({ req: { user } }) => {
      if (!user) return true
      if (user.role === 'admin' || user.role === 'astrologer') return true
      return { id: { equals: user.id } }
    },
    read: ({ req: { user } }) => {
      const currentUser = user as any
      if (currentUser?.role === 'admin' || currentUser?.role === 'astrologer') return true
      return { id: { equals: currentUser?.id } }
    },
    update: ({ req: { user } }) => {
      const currentUser = user as any
      if (currentUser?.role === 'admin') return true
      return { id: { equals: currentUser?.id } }
    },
  },
  fields: [
    {
      name: 'fullName',
      type: 'text',
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      unique: true,
      index: true,
      required: true,
    },
    {
      name: 'phone',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        description: 'Customer mobile number (optional for Google sign-in)',
      },
    },
    {
      name: 'googleId',
      type: 'text',
      admin: { readOnly: true },
    },
    {
      name: 'avatar',
      type: 'text',
      admin: { description: 'Google profile picture URL' },
    },
    {
      name: 'authProvider',
      type: 'select',
      defaultValue: 'phone',
      options: [
        { label: 'Phone OTP', value: 'phone' },
        { label: 'Google', value: 'google' },
        { label: 'Email', value: 'email' },
      ],
    },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'customer',
      options: [
        { label: 'Customer', value: 'customer' },
        { label: 'Astrologer', value: 'astrologer' },
        { label: 'Admin', value: 'admin' },
      ],
      access: {
        update: ({ req: { user } }) => (user as any)?.role === 'admin',
      },
    },
    {
      name: 'dob',
      type: 'date',
      label: 'Date of Birth',
    },
    {
      name: 'tob',
      type: 'text',
      label: 'Time of Birth (e.g. 06:45 AM)',
    },
    {
      name: 'pob',
      type: 'text',
      label: 'Place of Birth (City, State, Country)',
    },
    {
      name: 'fcmToken',
      type: 'text',
      admin: { readOnly: true },
    },
  ],
}

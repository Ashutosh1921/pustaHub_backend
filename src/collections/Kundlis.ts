import type { CollectionConfig } from 'payload'

export const Kundlis: CollectionConfig = {
  slug: 'kundlis',
  admin: {
    useAsTitle: 'nativeName',
    defaultColumns: ['nativeName', 'dob', 'lagnaRashiName', 'moonRashiName', 'panditStatus', 'createdAt'],
  },
  access: {
    read: () => true,
    create: () => true,
    update: ({ req: { user } }) => {
      const currentUser = user as any
      return !!currentUser
    },
    delete: ({ req: { user } }) => {
      const currentUser = user as any
      return currentUser?.role === 'admin' || currentUser?.role === 'astrologer'
    },
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      label: 'Seeker / User Account',
    },
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      label: 'Payment Order Reference',
    },
    {
      name: 'nativeName',
      type: 'text',
      required: true,
      label: 'Native Full Name',
    },
    {
      name: 'gender',
      type: 'select',
      options: ['Male', 'Female', 'Other'],
      defaultValue: 'Male',
      label: 'Gender',
    },
    {
      name: 'dob',
      type: 'text',
      required: true,
      label: 'Date of Birth (YYYY-MM-DD)',
    },
    {
      name: 'tob',
      type: 'text',
      required: true,
      label: 'Time of Birth (HH:MM)',
    },
    {
      name: 'pob',
      type: 'text',
      required: true,
      label: 'Place of Birth (City / Town)',
    },
    {
      name: 'latitude',
      type: 'number',
      label: 'Latitude',
    },
    {
      name: 'longitude',
      type: 'number',
      label: 'Longitude',
    },
    {
      name: 'ayanamsaDegree',
      type: 'number',
      label: 'Lahiri Ayanamsha (Degrees)',
    },
    {
      name: 'lagnaRashiNumber',
      type: 'number',
      label: 'Lagna Rashi Number (1-12)',
    },
    {
      name: 'lagnaRashiName',
      type: 'text',
      label: 'Lagna / Ascendant Sign',
    },
    {
      name: 'lagnaDegree',
      type: 'number',
      label: 'Lagna Degree in Sign',
    },
    {
      name: 'lagnaNakshatra',
      type: 'text',
      label: 'Lagna Nakshatra',
    },
    {
      name: 'moonRashiNumber',
      type: 'number',
      label: 'Moon Rashi Number (1-12)',
    },
    {
      name: 'moonRashiName',
      type: 'text',
      label: 'Moon Sign (Janma Rashi)',
    },
    {
      name: 'janmaNakshatra',
      type: 'text',
      label: 'Janma Nakshatra',
    },
    {
      name: 'janmaNakshatraPada',
      type: 'number',
      label: 'Nakshatra Pada (1-4)',
    },
    {
      name: 'sunSign',
      type: 'text',
      label: 'Sun Sign (Surya Rashi)',
    },
    {
      name: 'planets',
      type: 'json',
      label: 'Planetary Longitudes & Placements (JSON)',
    },
    {
      name: 'houses',
      type: 'json',
      label: '12 Houses / Bhavas Placements (JSON)',
    },
    {
      name: 'doshas',
      type: 'json',
      label: 'Dosha Evaluations (Mangal, Sade Sati, Kaal Sarp)',
    },
    {
      name: 'recommendations',
      type: 'json',
      label: 'Vedic Remedies & Gemstone Recommendations',
    },
    // Pandit Review & Correction Section
    {
      name: 'panditStatus',
      type: 'select',
      defaultValue: 'VERIFIED_BY_PANDIT',
      options: [
        { label: 'Verified by Pandit', value: 'VERIFIED_BY_PANDIT' },
        { label: 'Corrected by Pandit', value: 'CORRECTED_BY_PANDIT' },
        { label: 'Auto Generated (Algorithms)', value: 'AUTO_GENERATED' },
        { label: 'Needs Review', value: 'NEEDS_REVIEW' },
      ],
      label: 'Pandit Verification Status',
      admin: {
        description: 'Astrologer / Pandit certified status for this Kundli',
      },
    },
    {
      name: 'panditNotes',
      type: 'textarea',
      label: 'Pandit / Astrologer Notes & Corrections',
      admin: {
        description: 'Custom notes or corrections written by Acharya / Pandit visible to seeker in app.',
      },
    },
  ],
}

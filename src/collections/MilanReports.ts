import type { CollectionConfig } from 'payload'

export const MilanReports: CollectionConfig = {
  slug: 'milan-reports',
  admin: {
    useAsTitle: 'groomName',
    defaultColumns: ['groomName', 'brideName', 'totalPoints', 'verdict', 'isUnlocked', 'createdAt'],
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
      required: false,
      label: 'Seeker / User Account',
    },
    {
      name: 'groomName',
      type: 'text',
      required: true,
      label: 'Groom (Var) Name',
    },
    {
      name: 'groomDob',
      type: 'text',
      required: true,
      label: 'Groom Date of Birth (YYYY-MM-DD)',
    },
    {
      name: 'groomTob',
      type: 'text',
      required: true,
      label: 'Groom Time of Birth (HH:MM)',
    },
    {
      name: 'groomPob',
      type: 'text',
      required: true,
      label: 'Groom Place of Birth',
    },
    {
      name: 'brideName',
      type: 'text',
      required: true,
      label: 'Bride (Kanya) Name',
    },
    {
      name: 'brideDob',
      type: 'text',
      required: true,
      label: 'Bride Date of Birth (YYYY-MM-DD)',
    },
    {
      name: 'brideTob',
      type: 'text',
      required: true,
      label: 'Bride Time of Birth (HH:MM)',
    },
    {
      name: 'bridePob',
      type: 'text',
      required: true,
      label: 'Bride Place of Birth',
    },
    {
      name: 'totalPoints',
      type: 'number',
      required: true,
      label: 'Total Gunas Matched (0-36)',
    },
    {
      name: 'percentage',
      type: 'number',
      label: 'Compatibility Percentage',
    },
    {
      name: 'verdict',
      type: 'text',
      label: 'Verdict Code (DIVINE / EXCELLENT / FAVORABLE / CAUTION)',
    },
    {
      name: 'verdictTitle',
      type: 'text',
      label: 'Verdict Title',
    },
    {
      name: 'hasNadiDosha',
      type: 'checkbox',
      label: 'Nadi Dosha Detected',
    },
    {
      name: 'hasBhakootDosha',
      type: 'checkbox',
      label: 'Bhakoot Dosha Detected',
    },
    {
      name: 'isUnlocked',
      type: 'checkbox',
      defaultValue: false,
      label: 'Full 36 Gunas & Official PDF Unlocked (Paid)',
    },
    {
      name: 'milanData',
      type: 'json',
      label: 'Complete Ashtakoota Milan JSON Calculation',
    },
  ],
  timestamps: true,
}

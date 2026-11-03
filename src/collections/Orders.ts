import type { CollectionConfig } from 'payload'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'orderId',
    defaultColumns: [
      'orderId',
      'customerName',
      'customerPhone',
      'bookTitle',
      'amount',
      'paymentStatus',
      'leadStatus',
      'createdAt',
    ],
  },
  access: {
    read: () => true,
    create: () => true,
    update: ({ req: { user } }) => {
      const currentUser = user as any
      return currentUser?.role === 'admin' || currentUser?.role === 'astrologer'
    },
  },
  fields: [
    {
      name: 'orderId',
      type: 'text',
      unique: true,
      required: true,
      admin: {
        description: 'Razorpay / System Order Identifier (e.g. order_xxxx)',
      },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: false,
      admin: {
        description: 'Linked user account (if authenticated)',
      },
    },
    {
      name: 'customerName',
      type: 'text',
      label: 'Customer Name',
      admin: {
        description: 'Name for lead generation & customer follow-up',
      },
    },
    {
      name: 'customerPhone',
      type: 'text',
      label: 'Customer Phone',
      admin: {
        description: 'Direct phone number for sales / astrologer follow-up',
      },
    },
    {
      name: 'customerEmail',
      type: 'text',
      label: 'Customer Email',
    },
    {
      name: 'orderType',
      type: 'select',
      defaultValue: 'BOOK',
      required: true,
      options: [
        { label: 'Book Purchase', value: 'BOOK' },
        { label: 'Bundle Purchase', value: 'BUNDLE' },
        { label: 'Vedic Kundli Report', value: 'KUNDLI_REPORT' },
        { label: 'Kundli Milan (Gun Milan) Report', value: 'MILAN_REPORT' },
      ],
    },
    {
      name: 'birthDetails',
      type: 'group',
      label: 'Birth Chart Parameters (Snapshot)',
      fields: [
        { name: 'fullName', type: 'text' },
        { name: 'gender', type: 'text' },
        { name: 'dob', type: 'text', label: 'Date of Birth (YYYY-MM-DD)' },
        { name: 'tob', type: 'text', label: 'Time of Birth (HH:MM)' },
        { name: 'pob', type: 'text', label: 'Place of Birth / City' },
      ],
    },
    {
      name: 'milanDetails',
      type: 'json',
      label: 'Kundli Milan Parameters (Snapshot)',
      admin: {
        description: 'Groom and bride birth details snapshot for Milan report fulfillment',
      },
    },
    {
      name: 'reportPdfUrl',
      type: 'text',
      label: 'Generated Kundli PDF Download URL',
      admin: {
        description: 'Direct link to download or read the customer Kundli PDF report',
      },
    },
    {
      name: 'book',
      type: 'relationship',
      relationTo: 'books',
      admin: {
        description: 'Book treatise being purchased (if single book)',
      },
    },
    {
      name: 'bookTitle',
      type: 'text',
      label: 'Book Title (Snapshot)',
      admin: {
        description: 'Preserved title of the book at time of checkout',
      },
    },
    {
      name: 'bundle',
      type: 'relationship',
      relationTo: 'bundles',
      admin: {
        description: 'Linked bundle / series (if bundle purchase)',
      },
    },
    {
      name: 'bundleTitle',
      type: 'text',
      label: 'Bundle Title (Snapshot)',
      admin: {
        description: 'Preserved title of the bundle at time of checkout',
      },
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
      admin: {
        description: 'Amount in INR',
      },
    },
    {
      name: 'currency',
      type: 'text',
      defaultValue: 'INR',
    },
    {
      name: 'paymentStatus',
      type: 'select',
      defaultValue: 'PENDING',
      options: [
        { label: 'Pending (Initiated)', value: 'PENDING' },
        { label: 'Success (Paid)', value: 'SUCCESS' },
        { label: 'Failed', value: 'FAILED' },
        { label: 'Cancelled / Abandoned', value: 'CANCELLED' },
      ],
      admin: {
        description: 'Live payment status - filters pending and abandoned carts for lead generation',
      },
    },
    {
      name: 'leadStatus',
      type: 'select',
      defaultValue: 'NEW',
      options: [
        { label: 'New Lead', value: 'NEW' },
        { label: 'Contacted', value: 'CONTACTED' },
        { label: 'Follow Up Scheduled', value: 'FOLLOW_UP' },
        { label: 'Converted', value: 'CONVERTED' },
        { label: 'Lost / Not Interested', value: 'LOST' },
      ],
      admin: {
        description: 'Lead generation & follow-up status for admin/astrologer team',
      },
    },
    {
      name: 'failureReason',
      type: 'text',
      label: 'Failure / Abandonment Reason',
      admin: {
        description: 'Details if the user dismissed modal, network dropped, or bank declined',
      },
    },
    {
      name: 'transactionId',
      type: 'text',
      label: 'Razorpay Payment ID',
      admin: {
        description: 'e.g. pay_xxxxx received on successful completion',
      },
    },
    {
      name: 'paymentGateway',
      type: 'text',
      defaultValue: 'Razorpay',
    },
    {
      name: 'adminNotes',
      type: 'textarea',
      label: 'Admin / Lead Notes',
      admin: {
        description: 'Internal notes regarding calls, special discounts, or astrologer notes',
      },
    },
  ],
}

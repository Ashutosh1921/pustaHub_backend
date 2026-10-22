import type { CollectionConfig } from 'payload'

export const Books: CollectionConfig = {
  slug: 'books',
  admin: {
    useAsTitle: 'title',
    defaultColumns: [
      'title',
      'category',
      'price',
      'rating',
      'isEditorsChoice',
      'isMostLoved',
      'isPublished',
    ],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'author',
      type: 'text',
      defaultValue: 'Acharya Devrat Shastri',
      required: true,
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        'Vedic Astrology',
        'Vastu Shastra',
        'Numerology',
        'Gemology',
        'Palmistry',
        'Tarot',
      ],
    },
    {
      name: 'price',
      type: 'number',
      required: true,
    },
    {
      name: 'originalPrice',
      type: 'number',
    },
    {
      name: 'rating',
      type: 'number',
      defaultValue: 4.8,
      min: 1,
      max: 5,
      admin: {
        step: 0.1,
        description: 'Customer rating between 1.0 and 5.0 (e.g. 4.9)',
      },
    },
    {
      name: 'reviewCount',
      type: 'number',
      defaultValue: 108,
      min: 0,
      admin: {
        description: 'Total number of customer reviews displayed in app (e.g. 108)',
      },
    },
    {
      name: 'isEditorsChoice',
      type: 'checkbox',
      defaultValue: false,
      label: "Mark as Editor's Choice (Hero 3D Card on Home)",
      admin: {
        description: 'Check this box to showcase this treatise in the main hero card on the Home screen',
      },
    },
    {
      name: 'isMostLoved',
      type: 'checkbox',
      defaultValue: true,
      label: "Show in 'Most Loved' Carousel",
      admin: {
        description: 'Showcase this book in the "Most loved" horizontal carousel on the Home screen',
      },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      required: false,
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
    },
    {
      name: 'pages',
      type: 'number',
      required: true,
    },
    {
      name: 'language',
      type: 'text',
      defaultValue: 'English',
    },
    {
      name: 'isFeatured',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'isPublished',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'tableOfContents',
      type: 'array',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'sampleContent',
      type: 'array',
      fields: [
        { name: 'pageNumber', type: 'number' },
        { name: 'title', type: 'text' },
        { name: 'body', type: 'textarea' },
      ],
    },
    {
      name: 'fullPdfFile',
      type: 'upload',
      relationTo: 'protected-media',
      required: false,
    },
    {
      name: 'externalPdfUrl',
      type: 'text',
      admin: {
        description: 'URL for dynamically generated PDFs (such as personalized Kundli reports)',
      },
    },
    {
      name: 'isKundliReport',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}

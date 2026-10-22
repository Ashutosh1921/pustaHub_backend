import type { GlobalConfig } from 'payload'

export const AppInfo: GlobalConfig = {
  slug: 'appinfo',
  label: 'App Info & Home Controls',
  access: {
    read: () => true,
    update: ({ req }) => {
      const user = req.user as any
      return !user ? true : user.role === 'admin' || user.role === 'astrologer'
    },
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: "Editor's Choice & Most Loved",
          fields: [
            {
              name: 'editorsChoiceBook',
              type: 'relationship',
              relationTo: 'books',
              label: "Editor's Choice Book (Hero 3D Card)",
              admin: {
                description: 'The featured book displayed in the 3D book cover on the Home screen hero section',
              },
            },
            {
              name: 'editorsChoiceHeadline',
              type: 'textarea',
              defaultValue: 'Wisdom that\nstays with\nyou.',
              label: 'Hero Main Headline',
              admin: {
                description: 'The prominent editorial headline shown on the hero card',
              },
            },
            {
              name: 'editorsChoiceSubtext',
              type: 'text',
              defaultValue: "Authentic translations of India's most enduring texts.",
              label: 'Hero Subtitle',
              admin: {
                description: 'Descriptive subtitle below the headline',
              },
            },
            {
              name: 'mostLovedBooks',
              type: 'relationship',
              relationTo: 'books',
              hasMany: true,
              label: 'Most Loved Books (Horizontal Carousel)',
              admin: {
                description: 'Select and reorder the exact treatises shown in the "Most loved" carousel on the Home screen',
              },
            },
          ],
        },
        {
          label: 'Kundli & Astrology Reports',
          fields: [
            {
              name: 'isKundliReportEnabled',
              type: 'checkbox',
              defaultValue: true,
              label: 'Enable Personalized Kundli Report in App',
            },
            {
              name: 'kundliReportPrice',
              type: 'number',
              defaultValue: 299,
              required: true,
              label: 'Report Price (₹ INR) [Dynamic Checkout Price]',
              admin: {
                description: 'The live price charged to users during Razorpay checkout. Change this anytime to run sales or price updates.',
              },
            },
            {
              name: 'kundliReportOriginalPrice',
              type: 'number',
              defaultValue: 599,
              label: 'Original Price (₹ INR) [Strikethrough Display]',
              admin: {
                description: 'Original reference price shown with strikethrough (e.g. ₹299 vs ₹599).',
              },
            },
            {
              name: 'kundliReportTitle',
              type: 'text',
              defaultValue: 'Personalized Vedic Kundli & Comprehensive Dosha Analysis',
              label: 'Report Title',
            },
            {
              name: 'kundliReportSubtitle',
              type: 'textarea',
              defaultValue: 'Comprehensive Janma Kundli, Lagna & Navamsha charts, planetary strengths, Mangal Dosha, Shani Sade Sati, Kaal Sarp Yoga & Astrologer-certified Vedic Gemstone recommendations.',
              label: 'Report Description / Subtitle',
            },
            {
              name: 'kundliReportBadge',
              type: 'text',
              defaultValue: '✦ MOST REVERED ASTROLOGY REPORT',
              label: 'Highlight Badge Text',
            },
            {
              name: 'kundliReportPagesEstimate',
              type: 'text',
              defaultValue: 'Full 10+ Pages PDF',
              label: 'Estimated Length Badge',
            },
          ],
        },
        {
          label: 'Announcements & Alerts',
          fields: [
            {
              name: 'isAlertActive',
              type: 'checkbox',
              defaultValue: true,
              label: 'Show Top Announcement Bar',
            },
            {
              name: 'alertText',
              type: 'text',
              defaultValue: '✦ Navratri Special: 25% Off All Sacred Astrology Treatises ✦',
              label: 'Announcement Text',
            },
            {
              name: 'alertType',
              type: 'select',
              defaultValue: 'festive',
              options: [
                { label: 'Festive / Gold', value: 'festive' },
                { label: 'Information / Blue', value: 'info' },
                { label: 'Special Sale / Green', value: 'sale' },
                { label: 'Important Notice / Red', value: 'warning' },
              ],
              label: 'Badge Style',
            },
            {
              name: 'alertLink',
              type: 'text',
              label: 'Action Link (e.g. StoreTab or book ID)',
              defaultValue: 'StoreTab',
            },
          ],
        },
        {
          label: 'Planetary Transit & Panchang',
          fields: [
            {
              name: 'todayTransitTitle',
              type: 'text',
              defaultValue: 'Jupiter (Guru) in Harmonious Trine with Sun',
              label: "Today's Planetary Transit Title",
            },
            {
              name: 'todayTransitDesc',
              type: 'textarea',
              defaultValue: 'Planetary alignments today amplify spiritual clarity, wealth expansion, and scholarly wisdom. Highly auspicious for study, meditation, and Vastu alignment.',
              label: 'Transit Overview & Astrological Guidance',
            },
            {
              name: 'panchang',
              type: 'group',
              label: 'Daily Vedic Panchang',
              fields: [
                {
                  name: 'tithi',
                  type: 'text',
                  defaultValue: 'Shukla Paksha Dashami',
                  label: 'Tithi (Lunar Day)',
                },
                {
                  name: 'nakshatra',
                  type: 'text',
                  defaultValue: 'Rohini Nakshatra',
                  label: 'Nakshatra (Lunar Mansion)',
                },
                {
                  name: 'shubhMuhurat',
                  type: 'text',
                  defaultValue: '11:45 AM – 12:35 PM (Abhijit)',
                  label: 'Shubh Muhurat (Auspicious Window)',
                },
                {
                  name: 'rahuKaal',
                  type: 'text',
                  defaultValue: '04:30 PM – 06:00 PM',
                  label: 'Rahu Kaal (Inauspicious Window)',
                },
              ],
            },
          ],
        },
        {
          label: 'Astrologer Profile & Stats',
          fields: [
            {
              name: 'astrologerName',
              type: 'text',
              defaultValue: 'Acharya Devrat Shastri',
              label: 'Astrologer Full Name',
            },
            {
              name: 'astrologerTitle',
              type: 'text',
              defaultValue: 'Celebrated Vedic Astrologer & Vastu Exponent',
              label: 'Designation & Credentials',
            },
            {
              name: 'avatarUrl',
              type: 'text',
              defaultValue: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&q=80',
              label: 'Avatar / Profile Image URL',
            },
            {
              name: 'bioQuote',
              type: 'textarea',
              defaultValue: 'Renowned disciple of the Varanasi Gurukul tradition, Acharya Devrat combines authentic Parashari astrology with scientific modern wisdom. His sacred books and spiritual treatises are revered across 40+ countries.',
              label: 'Featured Quote / Bio',
            },
            {
              name: 'experience',
              type: 'text',
              defaultValue: '24+ Years',
              label: 'Years of Practice',
            },
            {
              name: 'consultationsCount',
              type: 'text',
              defaultValue: '50,000+',
              label: 'Kundalis Analyzed',
            },
            {
              name: 'booksCount',
              type: 'text',
              defaultValue: '18+ Treatises',
              label: 'Sacred Treatises Count',
            },
            {
              name: 'countriesCount',
              type: 'text',
              defaultValue: '40+ Countries',
              label: 'Countries Reached',
            },
          ],
        },
        {
          label: 'Hero Promotional Banners',
          fields: [
            {
              name: 'heroBanners',
              type: 'array',
              label: 'Carousel Banners',
              defaultValue: [
                {
                  badge: 'SACRED RELEASE',
                  heading: '2nd World War & Vedic Astrology',
                  subheading: 'Karmic historical treatise revealing planetary forces behind global upheavals.',
                  actionText: 'Explore Treatise →',
                },
                {
                  badge: 'DAILY ASTROLOGY',
                  heading: 'Live Vedic Planetary Transits',
                  subheading: 'Align your career, finance, and relationships with daily cosmic movements.',
                  actionText: 'View Forecasts →',
                },
              ],
              fields: [
                {
                  name: 'badge',
                  type: 'text',
                  label: 'Badge Tag (e.g. NEW, FESTIVE)',
                  defaultValue: 'NEW',
                },
                {
                  name: 'heading',
                  type: 'text',
                  label: 'Banner Heading',
                  required: true,
                },
                {
                  name: 'subheading',
                  type: 'text',
                  label: 'Banner Subtitle',
                },
                {
                  name: 'actionText',
                  type: 'text',
                  label: 'Button Label',
                  defaultValue: 'Read Now →',
                },
              ],
            },
          ],
        },
        {
          label: 'Support & Contacts',
          fields: [
            {
              name: 'supportWhatsapp',
              type: 'text',
              defaultValue: '+91 9876543210',
              label: 'Support WhatsApp Number',
            },
            {
              name: 'supportEmail',
              type: 'text',
              defaultValue: 'support@pustakhub.com',
              label: 'Support Email Address',
            },
            {
              name: 'supportHours',
              type: 'text',
              defaultValue: '10:00 AM – 07:00 PM IST',
              label: 'Support Hours',
            },
          ],
        },
        {
          label: 'System & Maintenance',
          fields: [
            {
              name: 'maintenanceMode',
              type: 'checkbox',
              defaultValue: false,
              label: 'Enable Maintenance Mode (Hides shop, shows notice)',
            },
            {
              name: 'maintenanceMessage',
              type: 'text',
              defaultValue: 'Sacred server purification and planetary calculations in progress. We will be back shortly!',
              label: 'Maintenance Notice Text',
            },
            {
              name: 'minAppVersion',
              type: 'text',
              defaultValue: '1.0.0',
              label: 'Minimum Required App Version',
            },
          ],
        },
      ],
    },
  ],
}

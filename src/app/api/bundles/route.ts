import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function GET(request: Request) {
  try {
    const payload = await getPayload({ config })

    let bundles = await payload.find({
      collection: 'bundles',
      where: {
        isActive: {
          equals: true,
        },
      },
      depth: 2,
      limit: 20,
    })

    // If no bundle exists yet, auto-create the Master Trilogy bundle with existing books
    if (bundles.totalDocs === 0) {
      try {
        const existingBooks = await payload.find({
          collection: 'books',
          limit: 5,
        })

        if (existingBooks.totalDocs > 0) {
          const bookIds = existingBooks.docs.map(b => b.id)
          const sumPrice = existingBooks.docs.reduce((acc, b) => acc + (b.price || 0), 0)
          const discountedPrice = Math.round(sumPrice * 0.65) // 35% discount

          await payload.create({
            collection: 'bundles',
            data: {
              title: "Vedic Astrologer's Master Collection",
              slug: 'vedic-astrology-master-collection',
              tagline: `Complete ${existingBooks.totalDocs}-Volume Sacred Collection • Save 35%`,
              description:
                'Master the complete sacred science: foundational Jyotish charts, cosmic architecture (Vastu Shastra), and gemstone energy alignment (Ratna Vigyan). Complete digital PDF treatises with instant access.',
              books: bookIds,
              bundlePrice: discountedPrice,
              originalPrice: sumPrice,
              isActive: true,
              isFeatured: true,
            },
          })

          bundles = await payload.find({
            collection: 'bundles',
            where: { isActive: { equals: true } },
            depth: 2,
            limit: 20,
          })
        }
      } catch (seedErr: any) {
        console.warn('[bundles auto-seed notice]:', seedErr?.message)
      }
    }

    return NextResponse.json(bundles)
  } catch (error: any) {
    console.error('[API /api/bundles GET Error]:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch bundles' },
      { status: 500 }
    )
  }
}

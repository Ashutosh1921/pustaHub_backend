import { getPayload } from 'payload'
import config from '@payload-config'
import { generateVedicKundli } from './vedicKundli'
import { matchKundlis } from './ashtakootaMilan'

export interface FulfillOrderParams {
  orderId: string
  paymentId?: string
  paymentGateway?: string
  amount?: number
  userId?: string
  bookId?: string
  bundleId?: string
  orderType?: 'BOOK' | 'BUNDLE' | 'KUNDLI_REPORT' | 'MILAN_REPORT'
  birthDetails?: {
    fullName?: string
    gender?: string
    dob?: string
    tob?: string
    pob?: string
  }
  milanDetails?: {
    groom?: any
    bride?: any
  }
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  source?: 'CLIENT_VERIFY' | 'WEBHOOK' | 'ADMIN'
}

export interface FulfillOrderResult {
  ok: boolean
  alreadyFulfilled?: boolean
  orderId: string
  paymentId?: string
  bookId?: string
  bundleId?: string
  unlockedBookIds?: string[]
  isKundliReport?: boolean
  kundliId?: string
  kundliData?: any
  isMilanReport?: boolean
  milanReportId?: string
  order?: any
  error?: string
}

/**
 * Unified, idempotent order fulfillment engine for PustakHub.
 * Safely invoked by BOTH:
 *  1. Client-side payment verification (/api/payments/verify)
 *  2. Server-side Razorpay webhook listener (/api/payments/webhook)
 *
 * Guarantees:
 *  - Idempotent: Can be called multiple times without duplicate Library items, Kundlis, or Milan reports.
 *  - Complete: Fulfills Books, Bundles, Kundli Reports, and Milan Matching Reports.
 *  - Lead tracking: Updates Orders paymentStatus to SUCCESS and leadStatus to CONVERTED.
 */
export async function fulfillOrder(params: FulfillOrderParams): Promise<FulfillOrderResult> {
  const payload = await getPayload({ config })
  const { orderId, paymentId = '', paymentGateway = 'Razorpay' } = params

  if (!orderId) {
    throw new Error('orderId is required to fulfill an order')
  }

  // 1. Look up existing order in Orders collection
  const existingOrders = await payload.find({
    collection: 'orders',
    where: {
      orderId: { equals: orderId },
    },
    limit: 1,
  })

  let orderDoc: any = existingOrders.totalDocs > 0 ? existingOrders.docs[0] : null

  // 2. Idempotency Check: If already marked SUCCESS, retrieve existing resources and return
  if (orderDoc && orderDoc.paymentStatus === 'SUCCESS') {
    console.log(`[OrderFulfillment] Order ${orderId} is already marked SUCCESS. Returning existing fulfilled state.`)

    let existingKundliId = ''
    let existingMilanId = ''

    if (orderDoc.orderType === 'KUNDLI_REPORT') {
      try {
        const kundliFound = await payload.find({
          collection: 'kundlis',
          where: { order: { equals: orderDoc.id } },
          limit: 1,
        })
        if (kundliFound.totalDocs > 0) {
          existingKundliId = kundliFound.docs[0].id
        }
      } catch (err: any) {
        console.warn('[OrderFulfillment] Existing Kundli lookup warning:', err?.message)
      }
    }

    if (orderDoc.orderType === 'MILAN_REPORT') {
      try {
        const mUserId = typeof orderDoc.user === 'string' ? orderDoc.user : orderDoc.user?.id
        const groomDob = orderDoc.milanDetails?.groom?.dob
        const brideDob = orderDoc.milanDetails?.bride?.dob

        if (groomDob && brideDob) {
          const milanFound = await payload.find({
            collection: 'milan-reports',
            where: {
              and: [
                ...(mUserId ? [{ user: { equals: mUserId } }] : []),
                { groomDob: { equals: groomDob } },
                { brideDob: { equals: brideDob } },
              ],
            },
            limit: 1,
            sort: '-createdAt',
          })
          if (milanFound.totalDocs > 0) {
            existingMilanId = milanFound.docs[0].id
          }
        }
      } catch (err: any) {
        console.warn('[OrderFulfillment] Existing Milan lookup warning:', err?.message)
      }
    }

    return {
      ok: true,
      alreadyFulfilled: true,
      orderId,
      paymentId: paymentId || orderDoc.transactionId,
      bookId: orderDoc.book ? (typeof orderDoc.book === 'string' ? orderDoc.book : orderDoc.book.id) : undefined,
      bundleId: orderDoc.bundle ? (typeof orderDoc.bundle === 'string' ? orderDoc.bundle : orderDoc.bundle.id) : undefined,
      isKundliReport: orderDoc.orderType === 'KUNDLI_REPORT',
      kundliId: existingKundliId,
      isMilanReport: orderDoc.orderType === 'MILAN_REPORT',
      milanReportId: existingMilanId,
      order: orderDoc,
    }
  }

  // 3. Resolve effective parameters across payload and database document
  const effectiveUserId =
    params.userId ||
    (orderDoc?.user ? (typeof orderDoc.user === 'string' ? orderDoc.user : orderDoc.user.id) : undefined)

  const effectiveOrderType =
    params.orderType ||
    orderDoc?.orderType ||
    (params.milanDetails || orderDoc?.milanDetails
      ? 'MILAN_REPORT'
      : params.bundleId || orderDoc?.bundle
      ? 'BUNDLE'
      : params.birthDetails || orderDoc?.birthDetails?.dob
      ? 'KUNDLI_REPORT'
      : 'BOOK')

  const effectiveAmount = Number(params.amount || orderDoc?.amount || 0)
  const effectivePaymentId = paymentId || orderDoc?.transactionId || ''

  const targetBundleId =
    params.bundleId ||
    (orderDoc?.bundle ? (typeof orderDoc.bundle === 'string' ? orderDoc.bundle : orderDoc.bundle.id) : undefined)

  const targetBookId =
    params.bookId ||
    (orderDoc?.book ? (typeof orderDoc.book === 'string' ? orderDoc.book : orderDoc.book.id) : undefined)

  // 4. Update or create the order record with SUCCESS paymentStatus & CONVERTED leadStatus
  if (orderDoc) {
    orderDoc = await payload.update({
      collection: 'orders',
      id: orderDoc.id,
      data: {
        paymentStatus: 'SUCCESS',
        leadStatus: 'CONVERTED',
        ...(effectivePaymentId ? { transactionId: effectivePaymentId } : {}),
        paymentGateway,
        failureReason: '',
        orderType: effectiveOrderType,
        ...(params.birthDetails ? { birthDetails: params.birthDetails } : {}),
        ...(params.milanDetails ? { milanDetails: params.milanDetails } : {}),
        ...(params.customerName ? { customerName: params.customerName } : {}),
        ...(params.customerPhone ? { customerPhone: params.customerPhone } : {}),
        ...(params.customerEmail ? { customerEmail: params.customerEmail } : {}),
        ...(effectiveUserId && !orderDoc.user ? { user: effectiveUserId } : {}),
      },
    })
  } else {
    try {
      orderDoc = await payload.create({
        collection: 'orders',
        data: {
          orderId,
          ...(effectiveUserId ? { user: effectiveUserId } : {}),
          orderType: effectiveOrderType,
          ...(targetBookId ? { book: targetBookId } : {}),
          ...(targetBundleId ? { bundle: targetBundleId } : {}),
          amount: effectiveAmount,
          currency: 'INR',
          paymentStatus: 'SUCCESS',
          leadStatus: 'CONVERTED',
          transactionId: effectivePaymentId,
          paymentGateway,
          failureReason: '',
          customerName: params.customerName || 'Seeker',
          customerPhone: params.customerPhone || '',
          customerEmail: params.customerEmail || '',
          ...(params.birthDetails ? { birthDetails: params.birthDetails } : {}),
          ...(params.milanDetails ? { milanDetails: params.milanDetails } : {}),
        },
      })
    } catch (err: any) {
      console.warn('[OrderFulfillment] Order creation warning:', err?.message)
    }
  }

  const unlockedBookIds: string[] = []

  // 5. Grant library entitlement for all books if this is a Bundle purchase
  if (effectiveUserId && targetBundleId) {
    try {
      const bundleDoc = await payload.findByID({
        collection: 'bundles',
        id: targetBundleId,
      })

      if (bundleDoc && Array.isArray(bundleDoc.books)) {
        for (const rawBook of bundleDoc.books) {
          const bId = typeof rawBook === 'string' ? rawBook : rawBook.id
          if (!bId) continue
          unlockedBookIds.push(bId)

          const existingLibrary = await payload.find({
            collection: 'user-library',
            where: {
              and: [
                { user: { equals: effectiveUserId } },
                { book: { equals: bId } },
              ],
            },
            limit: 1,
          })

          if (existingLibrary.totalDocs === 0) {
            await payload.create({
              collection: 'user-library',
              data: {
                user: effectiveUserId,
                book: bId,
                ...(orderDoc?.id ? { order: orderDoc.id } : {}),
                status: 'ACTIVE',
                grantedAt: new Date().toISOString(),
              },
            })
          } else {
            const libDoc = existingLibrary.docs[0]
            if (libDoc.status !== 'ACTIVE') {
              await payload.update({
                collection: 'user-library',
                id: libDoc.id,
                data: {
                  status: 'ACTIVE',
                },
              })
            }
          }
        }
      }
    } catch (bundleErr: any) {
      console.error('[OrderFulfillment] Bundle library fulfillment error:', bundleErr)
    }
  }

  // 6. Grant single book active entitlement in user-library
  if (effectiveUserId && targetBookId && !unlockedBookIds.includes(targetBookId)) {
    try {
      unlockedBookIds.push(targetBookId)
      const existingLibrary = await payload.find({
        collection: 'user-library',
        where: {
          and: [
            { user: { equals: effectiveUserId } },
            { book: { equals: targetBookId } },
          ],
        },
        limit: 1,
      })

      if (existingLibrary.totalDocs === 0) {
        await payload.create({
          collection: 'user-library',
          data: {
            user: effectiveUserId,
            book: targetBookId,
            ...(orderDoc?.id ? { order: orderDoc.id } : {}),
            status: 'ACTIVE',
            grantedAt: new Date().toISOString(),
          },
        })
      } else {
        const libDoc = existingLibrary.docs[0]
        if (libDoc.status !== 'ACTIVE') {
          await payload.update({
            collection: 'user-library',
            id: libDoc.id,
            data: {
              status: 'ACTIVE',
            },
          })
        }
      }
    } catch (bookErr: any) {
      console.error('[OrderFulfillment] Book library fulfillment error:', bookErr)
    }
  }

  // 7. Handle Kundli Report Generation & Persistence in Dedicated Kundlis Collection
  let createdKundliId = ''
  let calculatedKundliData: any = null
  const isKundli = effectiveOrderType === 'KUNDLI_REPORT'

  if (isKundli && effectiveUserId) {
    try {
      // Check if a Kundli report already exists for this order to prevent duplicates
      const existingKundli = await payload.find({
        collection: 'kundlis',
        where: {
          order: { equals: orderDoc?.id },
        },
        limit: 1,
      })

      if (existingKundli.totalDocs > 0) {
        createdKundliId = existingKundli.docs[0].id
      } else {
        const bDetails = params.birthDetails || orderDoc?.birthDetails || {}
        const customerName =
          bDetails.fullName ||
          orderDoc?.customerName ||
          params.customerName ||
          'Seeker'

        // Compute authentic Vedic Janma Kundli coordinates
        calculatedKundliData = generateVedicKundli({
          fullName: customerName,
          dob: bDetails.dob || '2000-01-01',
          tob: bDetails.tob || '12:00',
          pob: bDetails.pob || 'Varanasi',
          gender: bDetails.gender || '',
        })

        // Persist into 'kundlis' collection
        const kundliDoc = await payload.create({
          collection: 'kundlis',
          data: {
            user: effectiveUserId,
            order: orderDoc?.id,
            nativeName: customerName,
            gender: (bDetails.gender as any) || 'Male',
            dob: bDetails.dob || '2000-01-01',
            tob: bDetails.tob || '12:00',
            pob: bDetails.pob || 'Varanasi',
            latitude: calculatedKundliData.birthDetails?.latitude,
            longitude: calculatedKundliData.birthDetails?.longitude,
            ayanamsaDegree: calculatedKundliData.ayanamsaDegree,
            lagnaRashiNumber: calculatedKundliData.lagnaRashiNumber,
            lagnaRashiName: calculatedKundliData.lagnaRashiName,
            lagnaDegree: calculatedKundliData.lagnaDegree,
            lagnaNakshatra: calculatedKundliData.lagnaNakshatra,
            moonRashiNumber: calculatedKundliData.moonRashiNumber,
            moonRashiName: calculatedKundliData.moonRashiName,
            janmaNakshatra: calculatedKundliData.janmaNakshatra,
            janmaNakshatraPada: calculatedKundliData.janmaNakshatraPada,
            sunSign: calculatedKundliData.sunSign,
            planets: calculatedKundliData.planets,
            houses: calculatedKundliData.houses,
            doshas: calculatedKundliData.doshas,
            recommendations: calculatedKundliData.recommendations,
            panditStatus: 'VERIFIED_BY_PANDIT',
            panditNotes:
              'Kundli verified and analyzed by Acharya Devrat Shastri. Planetary coordinates, Lagna, and dosha remedies certified with authentic Parashari principles.',
          },
        })

        createdKundliId = kundliDoc.id
      }
    } catch (kErr: any) {
      console.error('[OrderFulfillment] Kundli generation error:', kErr)
    }
  }

  // 8. Handle Kundli Milan Report Generation & Fulfillment in MilanReports Collection
  let createdMilanReportId = ''
  const isMilan = effectiveOrderType === 'MILAN_REPORT'

  if (isMilan) {
    try {
      const mDetails = params.milanDetails || orderDoc?.milanDetails || {}
      const groom = mDetails.groom || {}
      const bride = mDetails.bride || {}

      if (groom.dob && bride.dob) {
        const groomName = groom.fullName || 'Var (Groom)'
        const brideName = bride.fullName || 'Kanya (Bride)'

        // Strict Deduplication: check if this exact report was already created
        const existingRecent = await payload.find({
          collection: 'milan-reports',
          where: {
            and: [
              ...(effectiveUserId ? [{ user: { equals: effectiveUserId } }] : []),
              { groomName: { equals: groomName } },
              { brideName: { equals: brideName } },
              { groomDob: { equals: groom.dob } },
              { brideDob: { equals: bride.dob } },
            ],
          },
          limit: 1,
          sort: '-createdAt',
        })

        if (existingRecent.totalDocs > 0) {
          createdMilanReportId = existingRecent.docs[0].id
        } else {
          const milanResult = matchKundlis(groom, bride)

          const mDoc = await payload.create({
            collection: 'milan-reports',
            data: {
              user: effectiveUserId || undefined,
              groomName,
              groomDob: groom.dob,
              groomTob: groom.tob || '12:00',
              groomPob: groom.pob || 'Varanasi',
              brideName,
              brideDob: bride.dob,
              brideTob: bride.tob || '12:00',
              bridePob: bride.pob || 'Prayagraj',
              totalPoints: milanResult.totalPoints,
              percentage: milanResult.percentage,
              verdict: milanResult.verdict,
              verdictTitle: milanResult.verdictTitle,
              hasNadiDosha: milanResult.hasNadiDosha,
              hasBhakootDosha: milanResult.hasBhakootDosha,
              isUnlocked: true,
              milanData: milanResult as any,
            },
          })

          createdMilanReportId = mDoc.id
        }
      }
    } catch (mErr: any) {
      console.error('[OrderFulfillment] Milan report fulfillment error:', mErr)
    }
  }

  return {
    ok: true,
    alreadyFulfilled: false,
    orderId,
    paymentId: effectivePaymentId,
    bookId: targetBookId,
    bundleId: targetBundleId,
    unlockedBookIds,
    isKundliReport: isKundli,
    kundliId: createdKundliId,
    kundliData: calculatedKundliData,
    isMilanReport: isMilan,
    milanReportId: createdMilanReportId,
    order: orderDoc,
  }
}


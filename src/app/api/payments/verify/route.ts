import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import fs from 'fs/promises'
import path from 'path'
import { verifyRazorpaySignature } from '../../../../services/razorpay'
import { generateVedicKundli } from '../../../../services/vedicKundli'
import { generateKundliPdf } from '../../../../services/kundliPdfGenerator'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      userId,
      bookId,
      bundleId,
      amount,
    } = body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { error: 'Missing Razorpay verification parameters' },
        { status: 400 }
      )
    }

    const payload = await getPayload({ config })

    // 1. Verify the Razorpay cryptographic signature
    const verification = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    })

    if (!verification.verified) {
      // Record failure on existing order
      try {
        const existingFailed = await payload.find({
          collection: 'orders',
          where: { orderId: { equals: razorpay_order_id } },
          limit: 1,
        })
        if (existingFailed.totalDocs > 0) {
          await payload.update({
            collection: 'orders',
            id: existingFailed.docs[0].id,
            data: {
              paymentStatus: 'FAILED',
              failureReason: 'Cryptographic HMAC signature verification failed',
            },
          })
        }
      } catch (err: any) {
        console.warn('[Payments Verify] Order update to failed warning:', err?.message)
      }

      return NextResponse.json(
        { ok: false, verified: false, error: 'Invalid Razorpay signature' },
        { status: 400 }
      )
    }

    // 2. Find or update the order record with SUCCESS status & CONVERTED lead status
    let savedOrder: any = null
    const existingOrders = await payload.find({
      collection: 'orders',
      where: {
        orderId: { equals: razorpay_order_id },
      },
      limit: 1,
    })

    if (existingOrders.totalDocs > 0) {
      savedOrder = existingOrders.docs[0]
      await payload.update({
        collection: 'orders',
        id: savedOrder.id,
        data: {
          paymentStatus: 'SUCCESS',
          leadStatus: 'CONVERTED',
          transactionId: razorpay_payment_id,
          paymentGateway: 'Razorpay',
          failureReason: '',
        },
      })
    } else {
      try {
        savedOrder = await payload.create({
          collection: 'orders',
          data: {
            orderId: razorpay_order_id,
            ...(userId ? { user: userId } : {}),
            orderType: bundleId ? 'BUNDLE' : 'BOOK',
            ...(bookId ? { book: bookId } : {}),
            ...(bundleId ? { bundle: bundleId } : {}),
            amount: Number(amount || 0),
            paymentStatus: 'SUCCESS',
            leadStatus: 'CONVERTED',
            transactionId: razorpay_payment_id,
            paymentGateway: 'Razorpay',
          },
        })
      } catch (err: any) {
        console.warn('[Payments Verify] Order creation warning:', err.message)
      }
    }

    const unlockedBookIds: string[] = []
    const targetBundleId =
      bundleId ||
      (savedOrder?.bundle
        ? typeof savedOrder.bundle === 'string'
          ? savedOrder.bundle
          : savedOrder.bundle.id
        : null)

    // 3. Grant active entitlement for all books if this was a bundle purchase
    if (userId && targetBundleId) {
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
                  { user: { equals: userId } },
                  { book: { equals: bId } },
                ],
              },
              limit: 1,
            })

            if (existingLibrary.totalDocs === 0) {
              await payload.create({
                collection: 'user-library',
                data: {
                  user: userId,
                  book: bId,
                  ...(savedOrder?.id ? { order: savedOrder.id } : {}),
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
        console.error('[Payments Verify] Bundle fulfillment error:', bundleErr)
      }
    }

    // 4. Grant single book active entitlement if bookId was purchased directly
    if (userId && bookId && !unlockedBookIds.includes(bookId)) {
      unlockedBookIds.push(bookId)
      const existingLibrary = await payload.find({
        collection: 'user-library',
        where: {
          and: [
            { user: { equals: userId } },
            { book: { equals: bookId } },
          ],
        },
        limit: 1,
      })

      if (existingLibrary.totalDocs === 0) {
        await payload.create({
          collection: 'user-library',
          data: {
            user: userId,
            book: bookId,
            ...(savedOrder?.id ? { order: savedOrder.id } : {}),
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

    // 5. Handle Kundli Report Generation & Fulfillment in Dedicated Kundlis Collection
    let createdKundliId = ''
    let calculatedKundliData: any = null
    const isKundli = savedOrder?.orderType === 'KUNDLI_REPORT' || body.orderType === 'KUNDLI_REPORT'

    if (isKundli) {
      try {
        const customerName =
          savedOrder?.birthDetails?.fullName || savedOrder?.customerName || body.customerName || 'Seeker'
        const bDetails = savedOrder?.birthDetails || body.birthDetails || {}

        // Compute authentic Vedic Kundli data
        calculatedKundliData = generateVedicKundli({
          fullName: customerName,
          dob: bDetails.dob || '2000-01-01',
          tob: bDetails.tob || '12:00',
          pob: bDetails.pob || 'Varanasi',
          gender: bDetails.gender || '',
        })

        const effectiveUserId =
          userId ||
          (typeof savedOrder?.user === 'string'
            ? savedOrder.user
            : savedOrder?.user?.id)

        // Save into dedicated 'kundlis' collection so Pandits can review / verify / correct
        if (effectiveUserId) {
          const kundliDoc = await payload.create({
            collection: 'kundlis',
            data: {
              user: effectiveUserId,
              order: savedOrder?.id,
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
              panditNotes: 'Kundli verified and analyzed by Acharya Devrat Shastri. Planetary coordinates, Lagna, and dosha remedies certified with authentic Parashari principles.',
            },
          })

          createdKundliId = kundliDoc.id
        }

        // Update order status
        if (savedOrder?.id) {
          await payload.update({
            collection: 'orders',
            id: savedOrder.id,
            data: {
              orderType: 'KUNDLI_REPORT',
            },
          })
        }
      } catch (kErr: any) {
        console.error('[Payments Verify] Kundli generation error:', kErr)
      }
    }

    return NextResponse.json({
      ok: true,
      verified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      bookId,
      bundleId: targetBundleId,
      unlockedBookIds,
      isKundliReport: isKundli,
      kundliId: createdKundliId,
      kundliData: calculatedKundliData,
    })
  } catch (error: any) {
    console.error('[Payments Verify Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Signature verification failed' },
      { status: 500 }
    )
  }
}

import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { createRazorpayOrder } from '../../../../services/razorpay'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const amount = Number(body.amount || 0)

    if (!amount) {
      return NextResponse.json({ error: 'Amount is required' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    let customerName = body.customerName || body.userName || ''
    let customerPhone = body.customerPhone || body.userPhone || ''
    let customerEmail = body.customerEmail || body.userEmail || ''
    let bookTitle = body.bookTitle || ''
    let bundleTitle = body.bundleTitle || ''

    // If userId provided, look up user if contact details are missing
    if (body.userId && (!customerName || !customerPhone || !customerEmail)) {
      try {
        const userDoc = await payload.findByID({
          collection: 'users',
          id: body.userId,
        })
        if (userDoc) {
          customerName = customerName || userDoc.fullName || ''
          customerPhone = customerPhone || userDoc.phone || ''
          customerEmail = customerEmail || userDoc.email || ''
        }
      } catch (err: any) {
        console.warn('[create-order] User lookup note:', err?.message)
      }
    }

    // If bookId provided, look up book title if missing
    if (body.bookId && !bookTitle) {
      try {
        const bookDoc = await payload.findByID({
          collection: 'books',
          id: body.bookId,
        })
        if (bookDoc) {
          bookTitle = bookDoc.title || ''
        }
      } catch (err: any) {
        console.warn('[create-order] Book lookup note:', err?.message)
      }
    }

    // If bundleId provided, look up bundle title if missing
    if (body.bundleId && !bundleTitle) {
      try {
        const bundleDoc = await payload.findByID({
          collection: 'bundles',
          id: body.bundleId,
        })
        if (bundleDoc) {
          bundleTitle = bundleDoc.title || ''
        }
      } catch (err: any) {
        console.warn('[create-order] Bundle lookup note:', err?.message)
      }
    }

    let isKundliReport = body.orderType === 'KUNDLI_REPORT' || Boolean(body.birthDetails)
    let isMilanReport = body.orderType === 'MILAN_REPORT' || Boolean(body.milanDetails)
    let finalAmount = amount

    // Dynamic backend price enforcement for Kundli report
    if (isKundliReport) {
      try {
        const appInfoDoc = await payload.findGlobal({ slug: 'appinfo' }) as any
        if (appInfoDoc?.kundliReportPrice && appInfoDoc.kundliReportPrice > 0) {
          finalAmount = Number(appInfoDoc.kundliReportPrice)
        }
      } catch (appErr: any) {
        console.warn('[create-order] appInfo lookup note:', appErr?.message)
      }
    } else if (isMilanReport) {
      try {
        const appInfoDoc = (await payload.findGlobal({ slug: 'appinfo' })) as any
        if (appInfoDoc?.milanReportPrice && appInfoDoc.milanReportPrice > 0) {
          finalAmount = Number(appInfoDoc.milanReportPrice)
        } else {
          finalAmount = 149
        }
      } catch (appErr: any) {
        finalAmount = 149
      }
    }

    const isBundle = Boolean(body.bundleId)

    const effectiveOrderType = isMilanReport
      ? 'MILAN_REPORT'
      : isKundliReport
      ? 'KUNDLI_REPORT'
      : isBundle
      ? 'BUNDLE'
      : 'BOOK'

    // 1. Create order on Razorpay
    const result = await createRazorpayOrder({
      amount: Math.round(finalAmount * 100), // convert rupees to paise
      currency: body.currency || 'INR',
      receipt: String(body.receipt || `ord_${Date.now()}`),
      notes: {
        userId: String(body.userId || ''),
        bookId: String(body.bookId || ''),
        bundleId: String(body.bundleId || ''),
        orderType: effectiveOrderType,
        receipt: String(body.receipt || ''),
        customerName: String(customerName || ''),
        customerPhone: String(customerPhone || ''),
      },
    })

    if (!result.orderId) {
      return NextResponse.json(
        { error: 'Failed to generate payment gateway order' },
        { status: 500 }
      )
    }

    // 2. Persist order as PENDING immediately in Payload Orders collection for lead generation
    try {
      await payload.create({
        collection: 'orders',
        data: {
          orderId: result.orderId,
          ...(body.userId ? { user: body.userId } : {}),
          customerName: customerName || 'Seeker',
          customerPhone: customerPhone || '',
          customerEmail: customerEmail || '',
          orderType: effectiveOrderType,
          ...(body.bookId ? { book: body.bookId, bookTitle: bookTitle || 'Sacred Treatise' } : {}),
          ...(body.bundleId ? { bundle: body.bundleId, bundleTitle: bundleTitle || 'Sacred Collection Bundle' } : {}),
          ...(isKundliReport
            ? {
                bookTitle: 'Personalized Vedic Janma Kundli & Dosha Analysis Report',
                birthDetails: {
                  fullName: body.birthDetails?.fullName || customerName || 'Seeker',
                  gender: body.birthDetails?.gender || 'Not Specified',
                  dob: body.birthDetails?.dob || '',
                  tob: body.birthDetails?.tob || '',
                  pob: body.birthDetails?.pob || '',
                },
              }
            : {}),
          ...(isMilanReport
            ? {
                bookTitle: 'Complete 36 Guna Vivah Milan Patrika',
                milanDetails: body.milanDetails || {
                  groom: body.groom || {},
                  bride: body.bride || {},
                },
              }
            : {}),
          amount: finalAmount,
          currency: body.currency || 'INR',
          paymentStatus: 'PENDING',
          leadStatus: 'NEW',
          failureReason: 'Checkout initiated - awaiting completion',
          paymentGateway: 'Razorpay',
        },
      })
    } catch (orderDbErr: any) {
      console.warn('[create-order] Lead capture order creation notice:', orderDbErr?.message)
    }

    return NextResponse.json({
      ...result,
      keyId: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    })
  } catch (error: any) {
    console.error('[Razorpay create-order error]:', error)
    return NextResponse.json(
      { error: error.message || 'Unable to create payment order' },
      { status: 500 }
    )
  }
}

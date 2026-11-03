import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { verifyRazorpaySignature } from '../../../../services/razorpay'
import { fulfillOrder } from '../../../../services/orderFulfillment'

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

    // 1. Verify the Razorpay cryptographic signature
    const verification = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    })

    if (!verification.verified) {
      // Record failure on existing order
      try {
        const payload = await getPayload({ config })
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

    // 2. Fulfill order via unified fulfillment service (Books, Bundles, Kundli, Milan)
    const result = await fulfillOrder({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      paymentGateway: 'Razorpay',
      amount: Number(amount || 0),
      userId,
      bookId,
      bundleId,
      orderType: body.orderType,
      birthDetails: body.birthDetails,
      milanDetails: body.milanDetails,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      customerEmail: body.customerEmail,
      source: 'CLIENT_VERIFY',
    })

    return NextResponse.json({
      ok: true,
      verified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      bookId: result.bookId,
      bundleId: result.bundleId,
      unlockedBookIds: result.unlockedBookIds,
      isKundliReport: result.isKundliReport,
      kundliId: result.kundliId,
      kundliData: result.kundliData,
      isMilanReport: result.isMilanReport,
      milanReportId: result.milanReportId,
      alreadyFulfilled: result.alreadyFulfilled,
    })
  } catch (error: any) {
    console.error('[Payments Verify Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Signature verification failed' },
      { status: 500 }
    )
  }
}

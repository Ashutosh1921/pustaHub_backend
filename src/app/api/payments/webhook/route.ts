import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { verifyRazorpayWebhookSignature } from '../../../../services/razorpay'
import { fulfillOrder } from '../../../../services/orderFulfillment'

/**
 * Razorpay Webhook Endpoint (/api/payments/webhook)
 * Acts as the official asynchronous backup to capture all payments.
 *
 * Guarantees that even if the seeker's phone app crashed, the mobile OS killed the app in the background,
 * or network dropped before the client could send a verification request, this webhook:
 *  1. Verifies the Razorpay HMAC-SHA256 signature (via `x-razorpay-signature` header)
 *  2. Marks the order as SUCCESS and lead as CONVERTED
 *  3. Idempotently grants Book / Bundle access, or generates Kundli / Milan reports
 *  4. Acknowledges delivery to Razorpay with HTTP 200
 */
export async function POST(request: Request) {
  try {
    // 1. Read exact raw body string for HMAC cryptographic verification
    const rawBody = await request.text()
    const signature = request.headers.get('x-razorpay-signature') || ''

    if (!rawBody) {
      return NextResponse.json({ error: 'Empty webhook request body' }, { status: 400 })
    }

    // 2. Validate Razorpay Webhook Signature
    const isSignatureValid = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
    })

    const isDevelopment = process.env.NODE_ENV !== 'production'

    if (!isSignatureValid) {
      // In development mode, allow unsigned payload only for local debugging/manual testing
      if (isDevelopment && !signature) {
        console.warn('[Razorpay Webhook] [DEV NOTICE] Processing unsigned webhook payload for local testing.')
      } else {
        console.warn('[Razorpay Webhook] Webhook signature verification failed! Rejecting payload.')
        return NextResponse.json(
          { error: 'Invalid Razorpay webhook signature' },
          { status: 400 }
        )
      }
    }

    // 3. Parse JSON event payload
    let eventData: any = {}
    try {
      eventData = JSON.parse(rawBody)
    } catch (parseErr: any) {
      console.error('[Razorpay Webhook] JSON parse error:', parseErr?.message)
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
    }

    const event = eventData.event || eventData.type || ''
    console.log(`[Razorpay Webhook] Processing event: ${event}`)

    // 4. Handle Successful Payment Events: 'payment.captured' or 'order.paid'
    if (event === 'payment.captured' || event === 'order.paid' || eventData.status === 'captured') {
      const paymentEntity = eventData.payload?.payment?.entity || eventData.payment || {}
      const orderEntity = eventData.payload?.order?.entity || eventData.order || {}

      const orderId =
        orderEntity.id ||
        paymentEntity.order_id ||
        eventData.orderId ||
        eventData.payload?.orderId

      const paymentId = paymentEntity.id || eventData.paymentId || ''

      const amountPaise =
        paymentEntity.amount ||
        orderEntity.amount_paid ||
        orderEntity.amount ||
        eventData.amount ||
        0

      const amountInRupees = amountPaise > 0 ? Math.round(amountPaise / 100) : 0

      const notes = {
        ...(orderEntity.notes || {}),
        ...(paymentEntity.notes || {}),
        ...(eventData.notes || {}),
      }

      if (!orderId) {
        console.warn('[Razorpay Webhook] No orderId detected in captured payment payload:', eventData)
        return NextResponse.json(
          { ok: false, error: 'order_id missing in webhook payload' },
          { status: 400 }
        )
      }

      console.log(`[Razorpay Webhook] Fulfilling order ${orderId} (Payment ID: ${paymentId}, Amount: ₹${amountInRupees})...`)

      const result = await fulfillOrder({
        orderId,
        paymentId,
        paymentGateway: 'Razorpay',
        amount: amountInRupees,
        userId: notes.userId || undefined,
        bookId: notes.bookId || undefined,
        bundleId: notes.bundleId || undefined,
        orderType: notes.orderType || undefined,
        customerName: notes.customerName || paymentEntity.notes?.customerName || undefined,
        customerPhone: notes.customerPhone || paymentEntity.contact || undefined,
        customerEmail: paymentEntity.email || undefined,
        source: 'WEBHOOK',
      })

      console.log(`[Razorpay Webhook] Order ${orderId} fulfillment result:`, {
        alreadyFulfilled: result.alreadyFulfilled,
        unlockedBooks: result.unlockedBookIds?.length,
        kundliId: result.kundliId,
        milanReportId: result.milanReportId,
      })

      return NextResponse.json({
        status: 'ok',
        received: true,
        orderId,
        paymentId,
        alreadyFulfilled: result.alreadyFulfilled,
      })
    }

    // 5. Handle Payment Failed Event: 'payment.failed'
    if (event === 'payment.failed') {
      const paymentEntity = eventData.payload?.payment?.entity || eventData.payment || {}
      const orderId = paymentEntity.order_id || eventData.orderId
      const failureReason =
        paymentEntity.error_description ||
        paymentEntity.error_reason ||
        paymentEntity.error_code ||
        'Payment failed at Razorpay gateway'

      if (orderId) {
        try {
          const payload = await getPayload({ config })
          const existingOrders = await payload.find({
            collection: 'orders',
            where: {
              orderId: { equals: orderId },
            },
            limit: 1,
          })

          if (existingOrders.totalDocs > 0) {
            const orderDoc = existingOrders.docs[0]
            // Never downgrade an order that was already successfully paid
            if (orderDoc.paymentStatus !== 'SUCCESS') {
              await payload.update({
                collection: 'orders',
                id: orderDoc.id,
                data: {
                  paymentStatus: 'FAILED',
                  failureReason,
                  ...(paymentEntity.id ? { transactionId: paymentEntity.id } : {}),
                },
              })
              console.log(`[Razorpay Webhook] Order ${orderId} marked as FAILED (${failureReason})`)
            }
          }
        } catch (updateErr: any) {
          console.warn('[Razorpay Webhook] Failed order update warning:', updateErr?.message)
        }
      }

      return NextResponse.json({
        status: 'ok',
        received: true,
        orderId,
        paymentStatus: 'FAILED',
      })
    }

    // 6. Any other Razorpay event (refund.created, dispute, etc.)
    return NextResponse.json({
      status: 'ok',
      received: true,
      event,
    })
  } catch (error: any) {
    console.error('[Razorpay Webhook Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Internal webhook handler error' },
      { status: 500 }
    )
  }
}

import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const payload = await getPayload({ config })

    const orderId = body?.payload?.orderId || body?.orderId || body?.receipt || `ord_${Date.now()}`
    const userId = body?.payload?.userId || body?.userId
    const bookId = body?.payload?.bookId || body?.bookId
    const amount = Number(body?.payload?.amount || body?.amount || 0)
    const paymentStatus = body?.payload?.paymentStatus || body?.paymentStatus || 'SUCCESS'
    const failureReason = body?.payload?.failureReason || body?.failureReason || ''

    let savedOrder: any = null

    const existingOrders = await payload.find({
      collection: 'orders',
      where: {
        orderId: { equals: orderId },
      },
      limit: 1,
    })

    if (existingOrders.totalDocs > 0) {
      savedOrder = existingOrders.docs[0]
      await payload.update({
        collection: 'orders',
        id: savedOrder.id,
        data: {
          paymentStatus,
          leadStatus: paymentStatus === 'SUCCESS' ? 'CONVERTED' : savedOrder.leadStatus || 'NEW',
          ...(failureReason ? { failureReason } : {}),
        },
      })
    } else if (userId) {
      try {
        savedOrder = await payload.create({
          collection: 'orders',
          data: {
            orderId,
            user: userId,
            orderType: 'BOOK',
            ...(bookId ? { book: bookId } : {}),
            amount: amount || 0,
            paymentStatus,
            leadStatus: paymentStatus === 'SUCCESS' ? 'CONVERTED' : 'NEW',
            ...(failureReason ? { failureReason } : {}),
          },
        })
      } catch (err: any) {
        console.warn('[Webhook] Could not create order record:', err.message)
      }
    }

    if (paymentStatus === 'SUCCESS' && userId && bookId) {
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

    return NextResponse.json({
      ok: true,
      received: true,
      orderId,
      paymentStatus,
      userId,
      bookId,
    })
  } catch (error: any) {
    console.error('[Webhook error]:', error)
    return NextResponse.json({ error: error.message || 'Webhook handling failed' }, { status: 500 })
  }
}

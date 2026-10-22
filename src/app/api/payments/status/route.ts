import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { orderId, paymentStatus, failureReason, leadStatus } = body

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const existingOrders = await payload.find({
      collection: 'orders',
      where: {
        orderId: { equals: orderId },
      },
      limit: 1,
    })

    if (existingOrders.totalDocs === 0) {
      return NextResponse.json({ ok: false, error: 'Order not found' }, { status: 404 })
    }

    const orderDoc = existingOrders.docs[0]

    // Do not downgrade an already successful order
    if (orderDoc.paymentStatus === 'SUCCESS' && paymentStatus !== 'SUCCESS') {
      return NextResponse.json({
        ok: true,
        message: 'Order is already marked as SUCCESS, skipping status downgrade',
        orderId,
      })
    }

    const updateData: any = {
      paymentStatus: paymentStatus || orderDoc.paymentStatus,
    }

    if (failureReason) {
      updateData.failureReason = failureReason
    }

    if (leadStatus) {
      updateData.leadStatus = leadStatus
    }

    await payload.update({
      collection: 'orders',
      id: orderDoc.id,
      data: updateData,
    })

    return NextResponse.json({
      ok: true,
      orderId,
      paymentStatus: updateData.paymentStatus,
    })
  } catch (error: any) {
    console.error('[Payment status update error]:', error)
    return NextResponse.json(
      { error: error.message || 'Unable to update payment status' },
      { status: 500 }
    )
  }
}

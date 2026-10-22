import Razorpay from 'razorpay'
import crypto from 'crypto'

export function getRazorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  const key_secret = process.env.RAZORPAY_KEY_SECRET

  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials missing. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env')
  }

  return new Razorpay({
    key_id,
    key_secret,
  })
}

export async function createRazorpayOrder(payload: {
  amount: number // in paise (e.g. 50000 = Rs 500)
  currency?: string
  receipt?: string
  notes?: Record<string, string>
}) {
  const razorpay = getRazorpayClient()
  const options = {
    amount: Math.round(payload.amount),
    currency: payload.currency || 'INR',
    receipt: payload.receipt || `rcpt_${Date.now()}`,
    notes: payload.notes || {},
  }

  const order = await razorpay.orders.create(options)

  return {
    ok: true,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    receipt: order.receipt,
    keyId: process.env.RAZORPAY_KEY_ID,
    gateway: 'Razorpay',
  }
}

export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
}: {
  orderId: string
  paymentId: string
  signature: string
}) {
  const key_secret = process.env.RAZORPAY_KEY_SECRET || ''
  const generatedSignature = crypto
    .createHmac('sha256', key_secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')

  const verified = generatedSignature === signature
  return {
    ok: verified,
    verified,
    orderId,
    paymentId,
  }
}

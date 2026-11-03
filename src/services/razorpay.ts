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

/**
 * Validates the HMAC-SHA256 signature sent by Razorpay on webhooks via `x-razorpay-signature`.
 * Uses constant-time comparison to prevent timing attacks.
 */
export function verifyRazorpayWebhookSignature({
  rawBody,
  signature,
  secret,
}: {
  rawBody: string
  signature: string
  secret?: string
}): boolean {
  // Allow configured webhook secret, or fallback to key secret
  const webhookSecret =
    secret ||
    process.env.RAZORPAY_WEBHOOK_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    ''

  if (!webhookSecret || !signature) {
    return false
  }

  try {
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex')

    const expectedBuf = Buffer.from(expectedSignature, 'utf8')
    const signatureBuf = Buffer.from(signature, 'utf8')

    if (expectedBuf.length !== signatureBuf.length) {
      return false
    }

    return crypto.timingSafeEqual(expectedBuf, signatureBuf)
  } catch (err: any) {
    console.error('[verifyRazorpayWebhookSignature error]:', err?.message)
    return false
  }
}

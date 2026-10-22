import { NextResponse } from 'next/server'

import { sendOtpSMS } from '../../../../services/sms'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const phone = String(body.phone || '').trim()

    if (!phone) {
      return NextResponse.json({ error: 'Phone is required' }, { status: 400 })
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000))
    const result = await sendOtpSMS(phone, otp)

    return NextResponse.json({
      otp,
      ...result,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Unable to send OTP' }, { status: 500 })
  }
}

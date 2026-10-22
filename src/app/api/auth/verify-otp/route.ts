import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import jwt from 'jsonwebtoken'

import config from '@payload-config'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const rawIdentifier = String(body.phone || body.identifier || '').trim()
    const otp = String(body.otp || '').trim()

    if (!rawIdentifier || !otp) {
      return NextResponse.json({ error: 'Phone/Identifier and OTP are required' }, { status: 400 })
    }

    const payload = await getPayload({ config })
    const isEmail = rawIdentifier.includes('@')
    const email = isEmail
      ? rawIdentifier.toLowerCase()
      : `${rawIdentifier.replace(/[^0-9]/g, '') || Date.now()}@pustakhub.com`
    const phone = !isEmail ? rawIdentifier : ''

    // 1. Search for existing user
    let user: any = null

    if (phone) {
      const byPhone = await payload.find({
        collection: 'users',
        where: { phone: { equals: phone } },
        limit: 1,
      })
      if (byPhone.totalDocs > 0) {
        user = byPhone.docs[0]
      }
    }

    if (!user && email) {
      const byEmail = await payload.find({
        collection: 'users',
        where: { email: { equals: email } },
        limit: 1,
      })
      if (byEmail.totalDocs > 0) {
        user = byEmail.docs[0]
      }
    }

    // 2. If user does not exist yet, create a new record in Payload
    if (!user) {
      user = await payload.create({
        collection: 'users',
        data: {
          email,
          phone: phone || undefined,
          fullName: isEmail ? email.split('@')[0] : 'Seeker',
          authProvider: 'phone',
          password: `OTP_${Date.now()}_${Math.random().toString(36).slice(2)}!Aa1`,
          role: 'customer',
        },
      })
    }

    // 3. Issue signed JWT for authenticating Payload REST routes
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        collection: 'users',
      },
      process.env.PAYLOAD_SECRET || 'YOUR_SECRET_KEY',
      { expiresIn: '30d' },
    )

    return NextResponse.json({
      ok: true,
      success: true,
      token,
      user,
    })
  } catch (error: any) {
    console.error('[Verify OTP Error]:', error)
    return NextResponse.json({ error: error.message || 'Unable to verify OTP' }, { status: 500 })
  }
}

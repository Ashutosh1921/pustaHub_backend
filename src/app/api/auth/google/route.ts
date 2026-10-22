import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import jwt from 'jsonwebtoken'

import config from '@payload-config'

export async function POST(req: NextRequest) {
  try {
    const { email, fullName, googleId, photo } = await req.json()

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const existingUsers = await payload.find({
      collection: 'users',
      where: {
        email: { equals: String(email).toLowerCase() },
      },
      limit: 1,
    })

    let user

    if (existingUsers.totalDocs > 0) {
      user = existingUsers.docs[0]

      if (!user.googleId || !user.avatar) {
        user = await payload.update({
          collection: 'users',
          id: user.id,
          data: {
            googleId: googleId || user.googleId,
            avatar: photo || user.avatar,
          },
        })
      }
    } else {
      user = await payload.create({
        collection: 'users',
        data: {
          email: String(email).toLowerCase(),
          fullName: fullName || 'Seeker',
          googleId,
          avatar: photo,
          authProvider: 'google',
          password: `GAuth_${Date.now()}_${Math.random().toString(36).slice(2)}!Aa1`,
          role: 'customer',
        },
      })
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        collection: 'users',
      },
      process.env.PAYLOAD_SECRET || 'YOUR_SECRET_KEY',
      { expiresIn: '30d' },
    )

    const isNewUser = existingUsers.totalDocs === 0 || !user.phone || !String(user.phone).trim();

    return NextResponse.json({
      success: true,
      token,
      user,
      isNewUser,
    })
  } catch (error: any) {
    console.error('[Google Auth Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 },
    )
  }
}

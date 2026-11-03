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

    const cleanEmail = String(email).toLowerCase().trim()
    const payload = await getPayload({ config })

    let existingUsers = await payload.find({
      collection: 'users',
      where: {
        email: { equals: cleanEmail },
      },
      limit: 1,
    })

    if (existingUsers.totalDocs === 0 && googleId) {
      existingUsers = await payload.find({
        collection: 'users',
        where: {
          googleId: { equals: String(googleId).trim() },
        },
        limit: 1,
      })
    }

    let user

    if (existingUsers.totalDocs > 0) {
      user = existingUsers.docs[0]

      const updateData: any = {}
      if (googleId && !user.googleId) updateData.googleId = String(googleId).trim()
      if (photo && !user.avatar) updateData.avatar = photo
      if (fullName && (!user.fullName || user.fullName === 'Seeker')) updateData.fullName = fullName

      if (Object.keys(updateData).length > 0) {
        user = await payload.update({
          collection: 'users',
          id: user.id,
          data: updateData,
        })
      }
    } else {
      user = await payload.create({
        collection: 'users',
        data: {
          email: cleanEmail,
          fullName: fullName || 'Seeker',
          googleId: googleId ? String(googleId).trim() : undefined,
          avatar: photo || undefined,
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

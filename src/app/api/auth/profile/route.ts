import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import jwt from 'jsonwebtoken'
import config from '@payload-config'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : authHeader

    let userId = body.userId

    if (token) {
      try {
        const decoded = jwt.decode(token) as any
        if (decoded?.id) {
          userId = decoded.id
        }
      } catch (e) {}
    }

    const payload = await getPayload({ config })
    let existingUser: any = null

    // 1. Try finding by MongoDB userId (ignore temporary client-side IDs like usr-*)
    if (userId && !String(userId).startsWith('usr-')) {
      try {
        existingUser = await payload.findByID({
          collection: 'users',
          id: userId,
        })
      } catch (e) {}
    }

    // 2. Try finding by email (case-insensitive & trimmed)
    if (!existingUser && body.email) {
      try {
        const byEmail = await payload.find({
          collection: 'users',
          where: { email: { equals: String(body.email).toLowerCase().trim() } },
          limit: 1,
        })
        if (byEmail.totalDocs > 0) existingUser = byEmail.docs[0]
      } catch (e) {}
    }

    // 3. Try finding by phone
    if (!existingUser && body.phone) {
      try {
        const byPhone = await payload.find({
          collection: 'users',
          where: { phone: { equals: String(body.phone).trim() } },
          limit: 1,
        })
        if (byPhone.totalDocs > 0) existingUser = byPhone.docs[0]
      } catch (e) {}
    }

    // 4. Try finding by googleId
    const candidateGid = body.googleId || (userId && !String(userId).startsWith('usr-') && /^\d+$/.test(String(userId)) ? String(userId) : null)
    if (!existingUser && candidateGid) {
      try {
        const byGid = await payload.find({
          collection: 'users',
          where: { googleId: { equals: candidateGid } },
          limit: 1,
        })
        if (byGid.totalDocs > 0) existingUser = byGid.docs[0]
      } catch (e) {}
    }

    // 5. Self-Healing Upsert: If user was not found, auto-create them instead of throwing 404
    if (!existingUser && (body.email || body.phone)) {
      const cleanEmail = body.email
        ? String(body.email).toLowerCase().trim()
        : `${(body.phone || '').replace(/[^0-9]/g, '') || Date.now()}@pustakhub.com`

      try {
        existingUser = await payload.create({
          collection: 'users',
          data: {
            email: cleanEmail,
            fullName: body.fullName || 'Seeker',
            phone: body.phone ? String(body.phone).trim() : undefined,
            googleId: candidateGid || undefined,
            avatar: body.photo || body.avatar || undefined,
            authProvider: candidateGid ? 'google' : 'phone',
            password: `Seeker_${Date.now()}_${Math.random().toString(36).slice(2)}!Aa1`,
            role: 'customer',
          },
        })
      } catch (createErr: any) {
        console.warn('[Profile Route] Auto-create user fallback warning:', createErr?.message)
      }
    }

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User account not found. Please provide valid userId, email, or phone.' },
        { status: 404 }
      )
    }

    const updateData: any = {}

    if (body.fullName !== undefined && body.fullName !== '') {
      updateData.fullName = String(body.fullName).trim()
    }
    if (body.phone !== undefined && body.phone !== '') {
      updateData.phone = String(body.phone).trim()
    }
    if (body.tob !== undefined) {
      updateData.tob = String(body.tob).trim()
    }
    if (body.pob !== undefined) {
      updateData.pob = String(body.pob).trim()
    }
    if (candidateGid && !existingUser.googleId) {
      updateData.googleId = candidateGid
    }
    if ((body.photo || body.avatar) && !existingUser.avatar) {
      updateData.avatar = body.photo || body.avatar
    }

    if (body.dob) {
      try {
        const parsed = new Date(body.dob)
        if (!isNaN(parsed.getTime())) {
          updateData.dob = parsed.toISOString()
        } else {
          updateData.dob = String(body.dob).trim()
        }
      } catch {
        updateData.dob = String(body.dob).trim()
      }
    }

    let updated = existingUser
    if (Object.keys(updateData).length > 0) {
      try {
        updated = await payload.update({
          collection: 'users',
          id: existingUser.id,
          data: updateData,
        })
      } catch (updateErr: any) {
        if (updateErr.message?.includes('duplicate key') || updateErr.message?.includes('phone')) {
          return NextResponse.json(
            { error: 'This phone number is already registered with another account.' },
            { status: 409 }
          )
        }
        throw updateErr
      }
    }

    const newJwtToken = jwt.sign(
      {
        id: updated.id,
        email: updated.email,
        collection: 'users',
      },
      process.env.PAYLOAD_SECRET || 'YOUR_SECRET_KEY',
      { expiresIn: '30d' },
    )

    return NextResponse.json({
      ok: true,
      success: true,
      token: newJwtToken,
      user: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
        dob: updated.dob,
        tob: updated.tob,
        pob: updated.pob,
        role: updated.role,
        avatar: updated.avatar,
      },
    })
  } catch (error: any) {
    console.error('[Update Profile API Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update user profile' },
      { status: 500 }
    )
  }
}

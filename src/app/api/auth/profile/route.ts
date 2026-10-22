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

    // 1. Try finding by userId
    if (userId) {
      try {
        existingUser = await payload.findByID({
          collection: 'users',
          id: userId,
        })
      } catch (e) {}
    }

    // 2. Try finding by email
    if (!existingUser && body.email) {
      try {
        const byEmail = await payload.find({
          collection: 'users',
          where: { email: { equals: String(body.email).toLowerCase() } },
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

    const updated = await payload.update({
      collection: 'users',
      id: existingUser.id,
      data: updateData,
    })

    return NextResponse.json({
      ok: true,
      success: true,
      user: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
        dob: updated.dob,
        tob: updated.tob,
        pob: updated.pob,
        role: updated.role,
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

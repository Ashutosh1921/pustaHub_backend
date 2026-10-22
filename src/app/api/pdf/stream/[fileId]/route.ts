import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import jwt from 'jsonwebtoken'
import fs from 'fs'
import path from 'path'

import config from '@payload-config'

import { generateSignedUrl } from '../../../../../services/storage'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> },
) {
  try {
    const { fileId } = await params
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : authHeader

    const isPreview = request.nextUrl.searchParams.get('preview') === 'true'
    const isRaw = request.nextUrl.searchParams.get('raw') === 'true'
    let userId = request.nextUrl.searchParams.get('userId')

    if (token) {
      try {
        const decoded = jwt.decode(token) as any
        if (decoded?.id) userId = decoded.id
      } catch (e) {}
    }

    const payload = await getPayload({ config })

    let book: any = null
    try {
      book = await payload.findByID({
        collection: 'books',
        id: fileId,
        depth: 2,
      })
    } catch (e) {}

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }

    // Access check: allow preview freely, otherwise require active library access
    if (!isPreview) {
      if (!userId) {
        return NextResponse.json({ error: 'Missing auth token or userId' }, { status: 401 })
      }

      const hasAccess = await payload.find({
        collection: 'user-library',
        where: {
          and: [
            { user: { equals: userId } },
            { book: { equals: fileId } },
            { status: { equals: 'ACTIVE' } },
          ],
        },
        limit: 1,
      })

      if (hasAccess.totalDocs === 0) {
        return NextResponse.json({ error: 'Access denied: Active purchase required' }, { status: 403 })
      }
    }

    // Locate PDF file: check ProtectedMedia relation
    const pdfMedia = book.fullPdfFile
    const filename = pdfMedia?.filename || (typeof pdfMedia === 'string' ? pdfMedia : null)

    // Check possible local storage locations
    const possiblePaths = [
      path.resolve(process.cwd(), '../protected-storage', filename || ''),
      path.resolve(process.cwd(), 'protected-storage', filename || ''),
      path.resolve(process.cwd(), '../protected-storage', '364_.pdf'),
      path.resolve(process.cwd(), '../protected-storage', '365_.pdf'),
    ]

    let foundLocalPath: string | null = null
    for (const p of possiblePaths) {
      if (fs.existsSync(p) && fs.statSync(p).isFile()) {
        foundLocalPath = p
        break
      }
    }

    // If client requested raw binary stream and local file exists, stream binary directly
    if (foundLocalPath && isRaw) {
      const fileBuffer = fs.readFileSync(foundLocalPath)
      return new Response(fileBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Length': fileBuffer.length.toString(),
          'Content-Disposition': `inline; filename="${filename || 'book.pdf'}"`,
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': '*',
        },
      })
    }

    // Build the streaming URL pointing to our raw endpoint
    const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
    const queryParams = new URLSearchParams()
    queryParams.set('raw', 'true')
    if (userId) queryParams.set('userId', userId)
    if (isPreview) queryParams.set('preview', 'true')

    const rawStreamUrl = `${serverUrl}/api/pdf/stream/${fileId}?${queryParams.toString()}`

    return NextResponse.json({
      ok: true,
      fileId,
      url: rawStreamUrl,
      title: book.title,
    })
  } catch (error: any) {
    console.error('[PDF Stream Error]:', error)
    return NextResponse.json({ error: error.message || 'Unable to stream PDF' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import jwt from 'jsonwebtoken'
import fs from 'fs'
import path from 'path'
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'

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

    // If client requested raw binary stream: stream from local disk or directly from AWS S3
    if (isRaw) {
      if (foundLocalPath) {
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

      // Stream directly from AWS S3
      if (filename) {
        try {
          const s3Client = new S3Client({
            region: process.env.AWS_REGION || 'ap-south-1',
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
            },
          })
          const s3Res = await s3Client.send(
            new GetObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET || 'skillastro2-110936968362-ap-south-1-an',
              Key: filename,
            })
          )
          if (s3Res.Body) {
            const bytes = await s3Res.Body.transformToByteArray()
            return new Response(bytes, {
              headers: {
                'Content-Type': 'application/pdf',
                'Content-Length': bytes.length.toString(),
                'Content-Disposition': `inline; filename="${filename}"`,
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, OPTIONS',
                'Access-Control-Allow-Headers': '*',
              },
            })
          }
        } catch (s3Err) {
          console.error('[PDF Stream Error] Failed to fetch from AWS S3:', s3Err)
        }
      }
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

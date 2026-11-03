import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')

    const payload = await getPayload({ config })

    const whereClause: any = {
      isUnlocked: { equals: true },
    }
    if (userId) {
      whereClause.user = { equals: userId }
    }

    const docs = await payload.find({
      collection: 'milan-reports',
      where: whereClause,
      sort: '-createdAt',
      limit: 50,
    })

    return NextResponse.json(
      {
        ok: true,
        docs: docs.docs,
        totalDocs: docs.totalDocs,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    )
  } catch (error: any) {
    console.error('[Milan History GET Error]:', error)
    return NextResponse.json(
      { ok: false, error: error.message || 'Error fetching Milan history' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const {
      userId,
      groomName,
      groomDob,
      groomTob,
      groomPob,
      brideName,
      brideDob,
      brideTob,
      bridePob,
      totalPoints,
      percentage,
      verdict,
      verdictTitle,
      hasNadiDosha,
      hasBhakootDosha,
      isUnlocked,
      milanData,
    } = body

    // Strictly enforce: only store paid (isUnlocked === true) Milan reports
    if (!isUnlocked) {
      return NextResponse.json({
        ok: true,
        stored: false,
        message: 'Only paid/unlocked Milan reports are stored on record.',
      })
    }

    if (!groomName || !brideName) {
      return NextResponse.json(
        { ok: false, error: 'Both groom and bride names are required' },
        { status: 400 }
      )
    }

    const payload = await getPayload({ config })

    // Deduplication check: return existing report if recently created for this couple
    const existing = await payload.find({
      collection: 'milan-reports',
      where: {
        and: [
          ...(userId ? [{ user: { equals: userId } }] : []),
          { groomName: { equals: groomName } },
          { brideName: { equals: brideName } },
          { groomDob: { equals: groomDob || '1995-01-01' } },
          { brideDob: { equals: brideDob || '1997-01-01' } },
        ],
      },
      limit: 1,
      sort: '-createdAt',
    })

    if (existing.totalDocs > 0) {
      const existingDoc = existing.docs[0]
      const docTime = new Date(existingDoc.createdAt).getTime()
      if (Date.now() - docTime < 24 * 60 * 60 * 1000) {
        return NextResponse.json({
          ok: true,
          doc: existingDoc,
          deduplicated: true,
        })
      }
    }

    const record = await payload.create({
      collection: 'milan-reports',
      data: {
        user: userId || undefined,
        groomName,
        groomDob: groomDob || '1995-01-01',
        groomTob: groomTob || '12:00',
        groomPob: groomPob || 'India',
        brideName,
        brideDob: brideDob || '1997-01-01',
        brideTob: brideTob || '12:00',
        bridePob: bridePob || 'India',
        totalPoints: Number(totalPoints) || 0,
        percentage: Number(percentage) || 0,
        verdict: verdict || 'FAVORABLE',
        verdictTitle: verdictTitle || 'Favorable Match',
        hasNadiDosha: Boolean(hasNadiDosha),
        hasBhakootDosha: Boolean(hasBhakootDosha),
        isUnlocked: true,
        milanData: milanData || null,
      },
    })

    return NextResponse.json({
      ok: true,
      doc: record,
    })
  } catch (error: any) {
    console.error('[Milan History POST Error]:', error)
    return NextResponse.json(
      { ok: false, error: error.message || 'Error saving Milan report' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ ok: false, error: 'Report ID is required' }, { status: 400 })
    }

    const payload = await getPayload({ config })
    await payload.delete({
      collection: 'milan-reports',
      id,
    })

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error('[Milan History DELETE Error]:', error)
    return NextResponse.json(
      { ok: false, error: error.message || 'Error deleting Milan report' },
      { status: 500 }
    )
  }
}

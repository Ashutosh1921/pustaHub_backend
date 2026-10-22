import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function GET() {
  try {
    const payload = await getPayload({ config })
    const appInfo = await payload.findGlobal({
      slug: 'appinfo',
      depth: 2,
    })

    return NextResponse.json({
      ok: true,
      data: appInfo,
    })
  } catch (error: any) {
    console.error('[AppInfo API Error]:', error)
    return NextResponse.json(
      {
        ok: false,
        error: error.message || 'Unable to fetch app info',
      },
      { status: 500 }
    )
  }
}

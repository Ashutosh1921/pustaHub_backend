import { NextResponse } from 'next/server';
import { matchKundlis } from '../../../../services/ashtakootaMilan';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * Dedicated Web API Endpoint for 36 Guna Ashtakoota Match Making
 * Path: POST /api/kundli_web/milan
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { groom, bride } = body;

    if (!groom || !bride) {
      return NextResponse.json(
        { ok: false, error: 'Both groom and bride birth coordinates are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!groom.dob || !bride.dob) {
      return NextResponse.json(
        { ok: false, error: 'Date of birth (YYYY-MM-DD) is required for both seekers.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const result = matchKundlis(groom, bride);

    return NextResponse.json(
      { ok: true, source: 'kundli_web', data: result },
      { headers: corsHeaders }
    );
  } catch (error: any) {
    console.error('[Web Milan API Error]:', error);
    return NextResponse.json(
      { ok: false, error: error.message || 'Error calculating Ashtakoota Milan' },
      { status: 500, headers: corsHeaders }
    );
  }
}


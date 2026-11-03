import { NextResponse } from 'next/server';
import { matchKundlis } from '../../../services/ashtakootaMilan';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { groom, bride } = body;

    if (!groom || !bride) {
      return NextResponse.json(
        { ok: false, error: 'Both groom and bride birth coordinates are required.' },
        { status: 400 }
      );
    }

    if (!groom.dob || !bride.dob) {
      return NextResponse.json(
        { ok: false, error: 'Date of birth (YYYY-MM-DD) is required for both seekers.' },
        { status: 400 }
      );
    }

    const result = matchKundlis(groom, bride);

    return NextResponse.json({
      ok: true,
      data: result,
    });
  } catch (error: any) {
    console.error('[Milan API Error]:', error);
    return NextResponse.json(
      { ok: false, error: error.message || 'Error calculating Ashtakoota Milan' },
      { status: 500 }
    );
  }
}

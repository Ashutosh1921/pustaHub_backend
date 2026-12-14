import { NextResponse } from 'next/server';
import { generateVedicKundli, BirthDetails } from '../../../../services/vedicKundli';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { fullName, dob, tob, pob, gender, latitude, longitude, timezoneOffset } = body;

    if (!dob) {
      return NextResponse.json(
        { ok: false, error: 'Date of birth (YYYY-MM-DD) is required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const birthDetails: BirthDetails = {
      fullName: fullName || 'Seeker',
      dob,
      tob: tob || '12:00',
      pob: pob || 'Varanasi',
      gender: gender || 'male',
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
      timezoneOffset: timezoneOffset ? Number(timezoneOffset) : 5.5,
    };

    const kundliData = generateVedicKundli(birthDetails);

    return NextResponse.json(
      { ok: true, data: kundliData },
      { headers: corsHeaders }
    );
  } catch (error: any) {
    console.error('[Kundli Calculate API Error]:', error);
    return NextResponse.json(
      { ok: false, error: error.message || 'Error calculating Vedic Kundli' },
      { status: 500, headers: corsHeaders }
    );
  }
}

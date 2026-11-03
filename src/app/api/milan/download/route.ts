import { NextResponse } from 'next/server';
import { generateMilanPdf } from '../../../../services/milanPdfGenerator';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { groom, bride, isFreePreview } = body;

    if (!groom || !bride) {
      return NextResponse.json(
        { ok: false, error: 'Both groom and bride birth coordinates are required.' },
        { status: 400 }
      );
    }

    const isFree = isFreePreview === true;
    const pdfBytes = await generateMilanPdf(groom, bride, isFree);

    return new NextResponse(pdfBytes as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Vivah_Milan_Patrika_${isFree ? 'Preview' : 'Official'}_${Date.now()}.pdf"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('[Milan PDF Download Error]:', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Error generating Milan PDF' },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const groom = {
      fullName: searchParams.get('gName') || 'Var (Groom)',
      dob: searchParams.get('gDob') || '1995-05-15',
      tob: searchParams.get('gTob') || '14:30',
      pob: searchParams.get('gPob') || 'Varanasi',
    };

    const bride = {
      fullName: searchParams.get('bName') || 'Kanya (Bride)',
      dob: searchParams.get('bDob') || '1997-08-22',
      tob: searchParams.get('bTob') || '09:15',
      pob: searchParams.get('bPob') || 'Prayagraj',
    };

    const isFree = searchParams.get('free') === 'true' || searchParams.get('isFree') === 'true';
    const pdfBytes = await generateMilanPdf(groom, bride, isFree);

    return new NextResponse(pdfBytes as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="Vivah_Milan_Patrika_${isFree ? 'Preview' : 'Official'}_${Date.now()}.pdf"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('[Milan PDF GET Error]:', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Error generating Milan PDF' },
      { status: 500 }
    );
  }
}

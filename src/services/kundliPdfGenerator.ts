import { PDFDocument, rgb, StandardFonts, PDFPage } from 'pdf-lib';
import { KundliReportData } from './vedicKundli';

function safeText(str: string | number | undefined | null): string {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/ॐ/g, 'OM')
    .replace(/✦/g, '*')
    .replace(/•/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[“”"]/g, '"')
    .replace(/[‘’']/g, "'")
    .replace(/°/g, ' deg')
    .replace(/₹/g, 'Rs.')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function drawSafeText(page: PDFPage, text: string | number | undefined | null, options: any) {
  const sanitized = safeText(text);
  if (!sanitized) return;
  page.drawText(sanitized, options);
}

export async function generateKundliPdf(data: KundliReportData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  // Colors
  const gold = rgb(0.898, 0.659, 0.231); // #E5A83B
  const darkBg = rgb(0.043, 0.043, 0.055); // #0B0B0E
  const cardBg = rgb(0.086, 0.078, 0.063); // #161410
  const borderBronze = rgb(0.239, 0.192, 0.122); // #3D311F
  const white = rgb(1, 1, 1);
  const textMuted = rgb(0.612, 0.643, 0.686); // #9CA3AF
  const lightGold = rgb(0.992, 0.902, 0.541); // #FDE68A
  const emerald = rgb(0.063, 0.725, 0.506); // #10B981

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  // --------------------------------------------------------------------------
  // PAGE 1: TITLE & CORE ASTRONOMICAL PLACEMENTS
  // --------------------------------------------------------------------------
  const page1 = pdfDoc.addPage([595.28, 841.89]); // A4 Size (points)
  const { width, height } = page1.getSize();

  // Draw Page 1 Background
  page1.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: darkBg,
  });

  // Outer Decorative Golden Border
  page1.drawRectangle({
    x: 20,
    y: 20,
    width: width - 40,
    height: height - 40,
    borderColor: borderBronze,
    borderWidth: 1.5,
  });
  page1.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: gold,
    borderWidth: 0.5,
  });

  // Top Sacred Header
  drawSafeText(page1, 'OM  PUSTAKHUB  VEDIC  REPOSITORIES  OM', {
    x: width / 2 - 125,
    y: height - 55,
    size: 11,
    font: fontBold,
    color: gold,
  });

  drawSafeText(page1, 'ASTROLOGICAL RESEARCH & VEDIC COMPUTATIONS DIVISION', {
    x: width / 2 - 145,
    y: height - 72,
    size: 7.5,
    font: fontRegular,
    color: textMuted,
  });

  // Dividing Golden Line
  page1.drawLine({
    start: { x: 45, y: height - 85 },
    end: { x: width - 45, y: height - 85 },
    thickness: 1,
    color: borderBronze,
  });

  // Report Main Title
  drawSafeText(page1, 'JANMA KUNDLI & DOSHA ANALYSIS', {
    x: width / 2 - 150,
    y: height - 120,
    size: 17,
    font: fontBold,
    color: white,
  });

  drawSafeText(page1, 'Comprehensive Sidereal Chart (Nirayana) - Lahiri Ayanamsha (Chitrapaksha)', {
    x: width / 2 - 170,
    y: height - 138,
    size: 9,
    font: fontItalic,
    color: lightGold,
  });

  // Customer Profile Card
  const cardY = height - 280;
  page1.drawRectangle({
    x: 45,
    y: cardY,
    width: width - 90,
    height: 125,
    color: cardBg,
    borderColor: borderBronze,
    borderWidth: 1,
  });

  drawSafeText(page1, '* NATIVE BIRTH INFORMATION', {
    x: 60,
    y: cardY + 102,
    size: 10,
    font: fontBold,
    color: gold,
  });

  const b = data.birthDetails;
  const col1X = 60;
  const col2X = 300;

  drawSafeText(page1, `Full Name: ${b.fullName || 'Seeker'}`, { x: col1X, y: cardY + 78, size: 10, font: fontBold, color: white });
  drawSafeText(page1, `Date of Birth: ${b.dob || 'N/A'}`, { x: col1X, y: cardY + 58, size: 9.5, font: fontRegular, color: textMuted });
  drawSafeText(page1, `Time of Birth: ${b.tob || 'N/A'} (IST)`, { x: col1X, y: cardY + 38, size: 9.5, font: fontRegular, color: textMuted });
  drawSafeText(page1, `Birthplace: ${b.pob || 'Varanasi, India'}`, { x: col1X, y: cardY + 18, size: 9.5, font: fontRegular, color: textMuted });

  drawSafeText(page1, `Ayanamsha: Lahiri (${data.ayanamsaDegree} deg)`, { x: col2X, y: cardY + 78, size: 9.5, font: fontRegular, color: textMuted });
  drawSafeText(page1, `Coordinates: ${b.latitude?.toFixed(2)} N, ${b.longitude?.toFixed(2)} E`, { x: col2X, y: cardY + 58, size: 9.5, font: fontRegular, color: textMuted });
  drawSafeText(page1, `Chart Style: North Indian (Diamond)`, { x: col2X, y: cardY + 38, size: 9.5, font: fontRegular, color: textMuted });
  drawSafeText(page1, `Calculated on: ${new Date().toLocaleDateString('en-IN')}`, { x: col2X, y: cardY + 18, size: 9.5, font: fontRegular, color: textMuted });

  // Four Primary Pillars Card
  const pillarsY = cardY - 145;
  page1.drawRectangle({
    x: 45,
    y: pillarsY,
    width: width - 90,
    height: 125,
    color: cardBg,
    borderColor: borderBronze,
    borderWidth: 1,
  });

  drawSafeText(page1, '* SACRED CORNERSTONES OF DESTINY', {
    x: 60,
    y: pillarsY + 102,
    size: 10,
    font: fontBold,
    color: gold,
  });

  // 4 Boxes
  const boxW = (width - 120) / 4;
  const pillarItems = [
    { label: 'LAGNA (ASCENDANT)', val: data.lagnaRashiName.split(' ')[0], sub: `${data.lagnaDegree} deg` },
    { label: 'MOON SIGN (RASHI)', val: data.moonRashiName.split(' ')[0], sub: 'Mind & Emotions' },
    { label: 'JANMA NAKSHATRA', val: data.janmaNakshatra, sub: `Pada ${data.janmaNakshatraPada}` },
    { label: 'SURYA (SUN SIGN)', val: data.sunSign.split(' ')[0], sub: 'Soul & Purpose' },
  ];

  pillarItems.forEach((item, idx) => {
    const bx = 55 + idx * (boxW + 3);
    page1.drawRectangle({
      x: bx,
      y: pillarsY + 15,
      width: boxW,
      height: 75,
      color: darkBg,
      borderColor: borderBronze,
      borderWidth: 0.8,
    });
    drawSafeText(page1, item.label, { x: bx + 6, y: pillarsY + 70, size: 6.5, font: fontBold, color: gold });
    drawSafeText(page1, item.val, { x: bx + 6, y: pillarsY + 48, size: 10, font: fontBold, color: white });
    drawSafeText(page1, item.sub, { x: bx + 6, y: pillarsY + 30, size: 8, font: fontRegular, color: textMuted });
  });

  // Astrologer Certified Seal
  const certY = pillarsY - 140;
  page1.drawRectangle({
    x: 45,
    y: certY,
    width: width - 90,
    height: 120,
    color: cardBg,
    borderColor: borderBronze,
    borderWidth: 1,
  });

  drawSafeText(page1, '* CERTIFIED ASTROLOGICAL SEAL', {
    x: 60,
    y: certY + 98,
    size: 10,
    font: fontBold,
    color: gold,
  });

  drawSafeText(
    page1,
    'This treatise report has been computed using ancient Parashari astronomical algorithms ' +
    'revered in the Kashi Gurukul tradition. Each planetary alignment is calculated to high sidereal ' +
    'precision and cross-verified against traditional Panchang principles.',
    {
      x: 60,
      y: certY + 65,
      size: 9,
      font: fontRegular,
      color: textMuted,
      lineHeight: 14,
    }
  );

  drawSafeText(page1, 'Acharya Devrat Shastri', { x: 60, y: certY + 28, size: 11, font: fontBold, color: white });
  drawSafeText(page1, 'Senior Vedic Astrologer & Vastu Exponent - PustakHub Varanasi', { x: 60, y: certY + 14, size: 8, font: fontItalic, color: gold });

  drawSafeText(page1, 'Page 1 of 3', { x: width / 2 - 18, y: 32, size: 8, font: fontRegular, color: textMuted });

  // --------------------------------------------------------------------------
  // PAGE 2: NORTH INDIAN KUNDLI CHART & PLANETARY EPHEMERIS TABLE
  // --------------------------------------------------------------------------
  const page2 = pdfDoc.addPage([595.28, 841.89]);

  page2.drawRectangle({ x: 0, y: 0, width, height, color: darkBg });
  page2.drawRectangle({ x: 20, y: 20, width: width - 40, height: height - 40, borderColor: borderBronze, borderWidth: 1.5 });
  page2.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: gold, borderWidth: 0.5 });

  drawSafeText(page2, '* LAGNA KUNDLI (BIRTH HOROSCOPE CHART)', {
    x: 45,
    y: height - 55,
    size: 13,
    font: fontBold,
    color: gold,
  });

  // DRAW NORTH INDIAN DIAMOND KUNDLI CHART
  const chartSize = 240;
  const chartX = (width - chartSize) / 2;
  const chartY = height - 315;

  // Outer Box
  page2.drawRectangle({
    x: chartX,
    y: chartY,
    width: chartSize,
    height: chartSize,
    color: cardBg,
    borderColor: gold,
    borderWidth: 1.5,
  });

  // Diagonals
  page2.drawLine({ start: { x: chartX, y: chartY }, end: { x: chartX + chartSize, y: chartY + chartSize }, thickness: 1, color: borderBronze });
  page2.drawLine({ start: { x: chartX, y: chartY + chartSize }, end: { x: chartX + chartSize, y: chartY }, thickness: 1, color: borderBronze });

  // Inner Diamond connecting midpoints
  const midX = chartX + chartSize / 2;
  const midY = chartY + chartSize / 2;
  page2.drawLine({ start: { x: midX, y: chartY + chartSize }, end: { x: chartX + chartSize, y: midY }, thickness: 1, color: gold });
  page2.drawLine({ start: { x: chartX + chartSize, y: midY }, end: { x: midX, y: chartY }, thickness: 1, color: gold });
  page2.drawLine({ start: { x: midX, y: chartY }, end: { x: chartX, y: midY }, thickness: 1, color: gold });
  page2.drawLine({ start: { x: chartX, y: midY }, end: { x: midX, y: chartY + chartSize }, thickness: 1, color: gold });

  // Render Rashi numbers & Planets in Houses
  const houseCoordinates: Record<number, { x: number; y: number }> = {
    1: { x: midX, y: chartY + chartSize - 40 }, // House 1 (Top Center Diamond)
    2: { x: chartX + 60, y: chartY + chartSize - 25 }, // House 2 (Top Left Corner)
    3: { x: chartX + 25, y: chartY + chartSize - 60 }, // House 3
    4: { x: chartX + 45, y: midY }, // House 4 (Left Diamond)
    5: { x: chartX + 25, y: chartY + 60 }, // House 5
    6: { x: chartX + 60, y: chartY + 25 }, // House 6
    7: { x: midX, y: chartY + 40 }, // House 7 (Bottom Center Diamond)
    8: { x: chartX + chartSize - 60, y: chartY + 25 }, // House 8
    9: { x: chartX + chartSize - 25, y: chartY + 60 }, // House 9
    10: { x: chartX + chartSize - 45, y: midY }, // House 10 (Right Diamond)
    11: { x: chartX + chartSize - 25, y: chartY + chartSize - 60 }, // House 11
    12: { x: chartX + chartSize - 60, y: chartY + chartSize - 25 }, // House 12
  };

  for (let h = 1; h <= 12; h++) {
    const pos = houseCoordinates[h];
    const hData = data.houses[h];
    if (pos && hData) {
      // Rashi Number
      drawSafeText(page2, String(hData.rashiNumber), {
        x: pos.x - 4,
        y: pos.y + 10,
        size: 9,
        font: fontBold,
        color: gold,
      });

      // Planets in this house
      if (hData.planets.length > 0) {
        drawSafeText(page2, hData.planets.join(' '), {
          x: pos.x - 14,
          y: pos.y - 8,
          size: 8.5,
          font: fontBold,
          color: white,
        });
      }
    }
  }

  // PLANETARY POSITIONS TABLE
  const tableY = chartY - 25;
  drawSafeText(page2, '* PLANETARY LONGITUDES & NAKSHATRAS', {
    x: 45,
    y: tableY,
    size: 11,
    font: fontBold,
    color: gold,
  });

  const tableHeaderY = tableY - 20;
  page2.drawRectangle({
    x: 45,
    y: tableHeaderY - 5,
    width: width - 90,
    height: 18,
    color: cardBg,
    borderColor: borderBronze,
    borderWidth: 1,
  });

  drawSafeText(page2, 'GRAHA (PLANET)', { x: 55, y: tableHeaderY, size: 7.5, font: fontBold, color: gold });
  drawSafeText(page2, 'RASHI (SIGN)', { x: 170, y: tableHeaderY, size: 7.5, font: fontBold, color: gold });
  drawSafeText(page2, 'DEGREES', { x: 280, y: tableHeaderY, size: 7.5, font: fontBold, color: gold });
  drawSafeText(page2, 'NAKSHATRA', { x: 370, y: tableHeaderY, size: 7.5, font: fontBold, color: gold });
  drawSafeText(page2, 'HOUSE', { x: 485, y: tableHeaderY, size: 7.5, font: fontBold, color: gold });

  let rowY = tableHeaderY - 22;
  data.planets.forEach((p, idx) => {
    if (idx % 2 === 0) {
      page2.drawRectangle({
        x: 45,
        y: rowY - 4,
        width: width - 90,
        height: 16,
        color: cardBg,
      });
    }

    drawSafeText(page2, p.sanskritName, { x: 55, y: rowY, size: 8, font: fontBold, color: white });
    drawSafeText(page2, p.rashiName, { x: 170, y: rowY, size: 8, font: fontRegular, color: textMuted });
    drawSafeText(page2, `${p.degreeInRashi.toFixed(1)} deg`, { x: 280, y: rowY, size: 8, font: fontRegular, color: white });
    drawSafeText(page2, `${p.nakshatra} (P-${p.pada})`, { x: 370, y: rowY, size: 8, font: fontRegular, color: textMuted });
    drawSafeText(page2, `Bhava ${p.house}`, { x: 485, y: rowY, size: 8, font: fontBold, color: gold });

    rowY -= 17;
  });

  drawSafeText(page2, 'Page 2 of 3', { x: width / 2 - 18, y: 32, size: 8, font: fontRegular, color: textMuted });

  // --------------------------------------------------------------------------
  // PAGE 3: COMPREHENSIVE DOSHA ANALYSIS & LIFE REMEDIES
  // --------------------------------------------------------------------------
  const page3 = pdfDoc.addPage([595.28, 841.89]);

  page3.drawRectangle({ x: 0, y: 0, width, height, color: darkBg });
  page3.drawRectangle({ x: 20, y: 20, width: width - 40, height: height - 40, borderColor: borderBronze, borderWidth: 1.5 });
  page3.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: gold, borderWidth: 0.5 });

  drawSafeText(page3, '* COMPREHENSIVE DOSHA & REMEDIAL ANALYSIS', {
    x: 45,
    y: height - 55,
    size: 13,
    font: fontBold,
    color: gold,
  });

  const doshas = data.doshas;

  // 1. Mangal Dosha Card
  const d1Y = height - 190;
  page3.drawRectangle({ x: 45, y: d1Y, width: width - 90, height: 120, color: cardBg, borderColor: borderBronze, borderWidth: 1 });
  drawSafeText(page3, '1. MANGAL (KUJA) DOSHA EVALUATION', { x: 60, y: d1Y + 98, size: 10, font: fontBold, color: gold });
  drawSafeText(
    page3,
    `Status: ${doshas.mangalDosha.hasDosha ? `Active (${doshas.mangalDosha.severity})` : 'No Dosha (Harmonious)'}`,
    { x: width - 220, y: d1Y + 98, size: 9, font: fontBold, color: doshas.mangalDosha.hasDosha ? lightGold : emerald }
  );
  drawSafeText(page3, doshas.mangalDosha.description, { x: 60, y: d1Y + 75, size: 8.5, font: fontRegular, color: white, lineHeight: 13 });
  drawSafeText(page3, 'Vedic Remedy:', { x: 60, y: d1Y + 38, size: 8.5, font: fontBold, color: gold });
  drawSafeText(page3, doshas.mangalDosha.remedy, { x: 60, y: d1Y + 22, size: 8, font: fontItalic, color: textMuted, lineHeight: 12 });

  // 2. Shani Sade Sati Card
  const d2Y = d1Y - 135;
  page3.drawRectangle({ x: 45, y: d2Y, width: width - 90, height: 120, color: cardBg, borderColor: borderBronze, borderWidth: 1 });
  drawSafeText(page3, '2. SHANI SADE SATI TRANSIT STATUS', { x: 60, y: d2Y + 98, size: 10, font: fontBold, color: gold });
  drawSafeText(
    page3,
    `Phase: ${doshas.sadeSati.phase}`,
    { x: width - 250, y: d2Y + 98, size: 9, font: fontBold, color: doshas.sadeSati.isActive ? lightGold : emerald }
  );
  drawSafeText(page3, doshas.sadeSati.description, { x: 60, y: d2Y + 75, size: 8.5, font: fontRegular, color: white, lineHeight: 13 });
  drawSafeText(page3, 'Saturn Discipline & Remedy:', { x: 60, y: d2Y + 38, size: 8.5, font: fontBold, color: gold });
  drawSafeText(page3, doshas.sadeSati.remedy, { x: 60, y: d2Y + 22, size: 8, font: fontItalic, color: textMuted, lineHeight: 12 });

  // 3. Kaal Sarp Yoga Card
  const d3Y = d2Y - 135;
  page3.drawRectangle({ x: 45, y: d3Y, width: width - 90, height: 120, color: cardBg, borderColor: borderBronze, borderWidth: 1 });
  drawSafeText(page3, '3. KAAL SARP YOGA EVALUATION', { x: 60, y: d3Y + 98, size: 10, font: fontBold, color: gold });
  drawSafeText(
    page3,
    `Status: ${doshas.kaalSarpDosha.hasDosha ? `Present (${doshas.kaalSarpDosha.type})` : 'Not Present'}`,
    { x: width - 220, y: d3Y + 98, size: 9, font: fontBold, color: doshas.kaalSarpDosha.hasDosha ? lightGold : emerald }
  );
  drawSafeText(page3, doshas.kaalSarpDosha.description, { x: 60, y: d3Y + 75, size: 8.5, font: fontRegular, color: white, lineHeight: 13 });
  drawSafeText(page3, 'Shiva Mahamrityunjaya Remedy:', { x: 60, y: d3Y + 38, size: 8.5, font: fontBold, color: gold });
  drawSafeText(page3, doshas.kaalSarpDosha.remedy, { x: 60, y: d3Y + 22, size: 8, font: fontItalic, color: textMuted, lineHeight: 12 });

  // 4. Sacred Life Recommendations Grid
  const recY = d3Y - 150;
  page3.drawRectangle({ x: 45, y: recY, width: width - 90, height: 135, color: cardBg, borderColor: borderBronze, borderWidth: 1 });
  drawSafeText(page3, '* SACRED REMEDIES & PERSONAL FORTUNE', { x: 60, y: recY + 112, size: 10, font: fontBold, color: gold });

  const r = data.recommendations;
  drawSafeText(page3, `Life Gemstone (Lagna Ratna): ${r.lifeGemstone}`, { x: 60, y: recY + 88, size: 9, font: fontBold, color: white });
  drawSafeText(page3, `Fortune Gemstone (Bhagya Ratna): ${r.luckyGemstone}`, { x: 60, y: recY + 70, size: 9, font: fontBold, color: white });
  drawSafeText(page3, `Favorable Colors: ${r.luckyColor}`, { x: 60, y: recY + 52, size: 9, font: fontRegular, color: textMuted });
  drawSafeText(page3, `Auspicious Day: ${r.luckyDay} - Lucky Number: ${r.luckyNumber}`, { x: 60, y: recY + 34, size: 9, font: fontRegular, color: textMuted });
  drawSafeText(page3, `Daily Sacred Beej Mantra: "${r.beejMantra}" (Chant 108 Times at Sunrise)`, { x: 60, y: recY + 14, size: 8.5, font: fontItalic, color: lightGold });

  drawSafeText(page3, 'Page 3 of 3 - End of Vedic Treatise Report', { x: width / 2 - 80, y: 32, size: 8, font: fontRegular, color: textMuted });

  return pdfDoc.save();
}

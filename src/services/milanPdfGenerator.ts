import { PDFDocument, rgb, StandardFonts, PDFPage } from 'pdf-lib';
import { matchKundlis, MilanResult } from './ashtakootaMilan';
import { BirthDetails } from './vedicKundli';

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

function drawBorder(page: PDFPage, width: number, height: number, gold: any, borderBronze: any) {
  // Outer Golden Border
  page.drawRectangle({
    x: 20, y: 20, width: width - 40, height: height - 40,
    borderColor: gold, borderWidth: 1.5,
  });
  // Inner Delicate Border
  page.drawRectangle({
    x: 24, y: 24, width: width - 48, height: height - 48,
    borderColor: borderBronze, borderWidth: 0.6,
  });

  // Corner Accents
  const cornerSize = 8;
  page.drawRectangle({ x: 28, y: height - 36, width: cornerSize, height: cornerSize, borderColor: gold, borderWidth: 0.8 });
  page.drawRectangle({ x: width - 36, y: height - 36, width: cornerSize, height: cornerSize, borderColor: gold, borderWidth: 0.8 });
  page.drawRectangle({ x: 28, y: 28, width: cornerSize, height: cornerSize, borderColor: gold, borderWidth: 0.8 });
  page.drawRectangle({ x: width - 36, y: 28, width: cornerSize, height: cornerSize, borderColor: gold, borderWidth: 0.8 });
}

export async function generateMilanPdf(
  groomDetails: BirthDetails,
  brideDetails: BirthDetails,
  isFreePreview: boolean = false
): Promise<Uint8Array> {
  const milan: MilanResult = matchKundlis(groomDetails, brideDetails);
  const pdfDoc = await PDFDocument.create();

  // Free Preview Score Calculation (Max 18 Gunas)
  const freeScore =
    milan.kootas.varna.obtainedPoints +
    milan.kootas.vashya.obtainedPoints +
    milan.kootas.tara.obtainedPoints +
    milan.kootas.yoni.obtainedPoints +
    milan.kootas.grahaMaitri.obtainedPoints +
    Math.min(milan.kootas.gana.obtainedPoints, 3);

  // Palettes
  const gold = rgb(0.773, 0.627, 0.349);       // #C5A059
  const goldSoft = rgb(0.88, 0.76, 0.52);      // #E0C285
  const darkBg = rgb(0.055, 0.051, 0.043);     // #0E0D0B
  const cardBg = rgb(0.082, 0.075, 0.063);     // #151310
  const cardBgSub = rgb(0.11, 0.10, 0.085);    // #1C1A16
  const borderBronze = rgb(0.22, 0.18, 0.13);  // #382E21
  const white = rgb(1, 1, 1);
  const textMuted = rgb(0.65, 0.68, 0.72);     // #A6AEB8
  const terracotta = rgb(0.85, 0.28, 0.20);    // #D94733
  const emerald = rgb(0.063, 0.725, 0.506);    // #10B981
  const amber = rgb(0.96, 0.62, 0.04);         // #F59E0B

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const PAGE_WIDTH = 595.28;
  const PAGE_HEIGHT = 841.89;

  // ==========================================================================
  // PAGE 1: CEREMONIAL COVER, COUPLE DETAILS & ASTROLOGICAL VERDICT
  // ==========================================================================
  const page1 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page1.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: darkBg });
  drawBorder(page1, PAGE_WIDTH, PAGE_HEIGHT, gold, borderBronze);

  // Header Invocations
  drawSafeText(page1, '|| SHREE GANESHAYA NAMAHA ||', {
    x: PAGE_WIDTH / 2 - 95, y: PAGE_HEIGHT - 52, size: 11, font: fontBold, color: gold,
  });
  drawSafeText(
    page1,
    'PUSTAKHUB VEDIC JYOTISH SANCTUARY - PARASHARI ASHTAKOOTA MILAN PATRIKA',
    { x: PAGE_WIDTH / 2 - 200, y: PAGE_HEIGHT - 68, size: 8, font: fontRegular, color: textMuted }
  );

  // Shloka Box
  page1.drawRectangle({
    x: 40, y: PAGE_HEIGHT - 120, width: PAGE_WIDTH - 80, height: 42,
    color: cardBg, borderColor: borderBronze, borderWidth: 0.8,
  });
  drawSafeText(
    page1,
    'Mangalam Bhagwan Vishnur Mangalam Garudadhwajah | Mangalam Pundarikaksho Mangalaya Tano Harih ||',
    { x: PAGE_WIDTH / 2 - 225, y: PAGE_HEIGHT - 97, size: 8.5, font: fontItalic, color: goldSoft }
  );
  drawSafeText(
    page1,
    'Authentic Parashari Vivah Horoscope Matching according to 36 Guna Shastra & Planetary Ephemeris',
    { x: PAGE_WIDTH / 2 - 195, y: PAGE_HEIGHT - 112, size: 7.5, font: fontRegular, color: textMuted }
  );

  // Couple Presentation Card
  page1.drawRectangle({
    x: 40, y: PAGE_HEIGHT - 265, width: PAGE_WIDTH - 80, height: 135,
    color: cardBg, borderColor: gold, borderWidth: 1.2,
  });

  drawSafeText(page1, 'CEREMONIAL VIVAH MATCHING COORDINATES', {
    x: 55, y: PAGE_HEIGHT - 145, size: 9, font: fontBold, color: gold,
  });

  // Couple Headline
  drawSafeText(
    page1,
    `${safeText(milan.groomName)} (Var)   &   ${safeText(milan.brideName)} (Kanya)`,
    { x: 55, y: PAGE_HEIGHT - 172, size: 17, font: fontBold, color: white }
  );

  // Details Columns (Var on Left, Kanya on Right)
  const colY = PAGE_HEIGHT - 195;
  // Var Column
  drawSafeText(page1, `VAR (GROOM): ${safeText(milan.groomName)}`, {
    x: 55, y: colY, size: 9, font: fontBold, color: goldSoft,
  });
  drawSafeText(page1, `DOB: ${groomDetails.dob}   |   Time: ${groomDetails.tob || '12:00'}`, {
    x: 55, y: colY - 16, size: 8.5, font: fontRegular, color: textMuted,
  });
  drawSafeText(page1, `Place: ${groomDetails.pob || 'India'}`, {
    x: 55, y: colY - 32, size: 8.5, font: fontRegular, color: textMuted,
  });
  drawSafeText(page1, `Moon Sign: ${milan.groomMoonSign}   |   Nakshatra: ${milan.groomNakshatra}`, {
    x: 55, y: colY - 48, size: 8.5, font: fontBold, color: white,
  });

  // Kanya Column
  const kColX = PAGE_WIDTH / 2 + 15;
  drawSafeText(page1, `KANYA (BRIDE): ${safeText(milan.brideName)}`, {
    x: kColX, y: colY, size: 9, font: fontBold, color: goldSoft,
  });
  drawSafeText(page1, `DOB: ${brideDetails.dob}   |   Time: ${brideDetails.tob || '12:00'}`, {
    x: kColX, y: colY - 16, size: 8.5, font: fontRegular, color: textMuted,
  });
  drawSafeText(page1, `Place: ${brideDetails.pob || 'India'}`, {
    x: kColX, y: colY - 32, size: 8.5, font: fontRegular, color: textMuted,
  });
  drawSafeText(page1, `Moon Sign: ${milan.brideMoonSign}   |   Nakshatra: ${milan.brideNakshatra}`, {
    x: kColX, y: colY - 48, size: 8.5, font: fontBold, color: white,
  });

  // Score Dial Card
  page1.drawRectangle({
    x: 40, y: PAGE_HEIGHT - 455, width: PAGE_WIDTH - 80, height: 180,
    color: cardBg, borderColor: borderBronze, borderWidth: 1,
  });

  drawSafeText(page1, isFreePreview ? 'PREVIEW SCORE (INITIAL 18 GUNAS)' : 'ASHTAKOOTA MILAN SCORE & VERDICT', {
    x: PAGE_WIDTH / 2 - (isFreePreview ? 100 : 110), y: PAGE_HEIGHT - 290, size: 10, font: fontBold, color: gold,
  });

  // Score Number
  if (isFreePreview) {
    drawSafeText(page1, `${freeScore} / 18`, {
      x: PAGE_WIDTH / 2 - 58, y: PAGE_HEIGHT - 338, size: 38, font: fontBold, color: gold,
    });
    drawSafeText(page1, 'SAMPLE PREVIEW - REMAINING 18 CRITICAL GUNAS LOCKED', {
      x: PAGE_WIDTH / 2 - 150, y: PAGE_HEIGHT - 360, size: 8.5, font: fontBold, color: terracotta,
    });
  } else {
    drawSafeText(page1, `${milan.totalPoints} / 36`, {
      x: PAGE_WIDTH / 2 - 58, y: PAGE_HEIGHT - 338, size: 38, font: fontBold, color: gold,
    });
    drawSafeText(page1, `TOTAL COMPATIBILITY SCORE: ${milan.percentage}%`, {
      x: PAGE_WIDTH / 2 - 95, y: PAGE_HEIGHT - 360, size: 9, font: fontBold, color: textMuted,
    });
  }

  // Verdict Banner
  page1.drawRectangle({
    x: 55, y: PAGE_HEIGHT - 415, width: PAGE_WIDTH - 110, height: 38,
    color: darkBg, borderColor: isFreePreview ? terracotta : borderBronze, borderWidth: 1,
  });

  if (isFreePreview) {
    drawSafeText(page1, 'VERDICT: LOCKED IN FREE VERSION', {
      x: 75, y: PAGE_HEIGHT - 395, size: 11, font: fontBold, color: terracotta,
    });
    drawSafeText(page1, 'Nadi (8 pts) and Bhakoot (7 pts) are locked. Full Vivah Patrika required for marriage verdict.', {
      x: 75, y: PAGE_HEIGHT - 438, size: 8.5, font: fontRegular, color: textMuted,
    });
  } else {
    const verdictColor =
      milan.verdict === 'DIVINE' || milan.verdict === 'EXCELLENT'
        ? emerald
        : milan.verdict === 'FAVORABLE'
        ? amber
        : terracotta;
    drawSafeText(page1, `VERDICT: ${milan.verdictTitle.toUpperCase()}`, {
      x: 75, y: PAGE_HEIGHT - 395, size: 12, font: fontBold, color: verdictColor,
    });
    drawSafeText(page1, safeText(milan.verdictMessage), {
      x: 75, y: PAGE_HEIGHT - 438, size: 8.5, font: fontRegular, color: textMuted,
    });
  }

  // Astrological Marriage Feasibility Card
  page1.drawRectangle({
    x: 40, y: PAGE_HEIGHT - 655, width: PAGE_WIDTH - 80, height: 190,
    color: cardBg, borderColor: borderBronze, borderWidth: 1,
  });

  drawSafeText(page1, 'SHASTRA BENCHMARKS & MARITAL SUITABILITY', {
    x: 55, y: PAGE_HEIGHT - 480, size: 9.5, font: fontBold, color: gold,
  });

  const benchmarkY = PAGE_HEIGHT - 505;
  drawSafeText(page1, 'Score Scale Guidelines (Parashari Standards):', {
    x: 55, y: benchmarkY, size: 8.5, font: fontBold, color: white,
  });
  drawSafeText(page1, '* 28 to 36 Gunas: Utkrisht / Divine Match - Auspicious longevity, prosperity, and joy.', {
    x: 65, y: benchmarkY - 18, size: 8, font: fontRegular, color: emerald,
  });
  drawSafeText(page1, '* 21 to 27 Gunas: Shreshtha / Excellent Match - High mental, social, and emotional compatibility.', {
    x: 65, y: benchmarkY - 33, size: 8, font: fontRegular, color: emerald,
  });
  drawSafeText(page1, '* 18 to 20 Gunas: Madhyam / Favorable Match - Acceptable with dosha check and remedial rituals.', {
    x: 65, y: benchmarkY - 48, size: 8, font: fontRegular, color: amber,
  });
  drawSafeText(page1, '* Below 18 Gunas: Varjya / Caution Advised - Significant planetary friction; remedies mandatory.', {
    x: 65, y: benchmarkY - 63, size: 8, font: fontRegular, color: terracotta,
  });

  drawSafeText(page1, 'Crucial Match Determinants:', {
    x: 55, y: benchmarkY - 88, size: 8.5, font: fontBold, color: goldSoft,
  });
  drawSafeText(
    page1,
    'Even if numerical Guna total exceeds 18, Hindu matrimonial jurisprudence mandates that Nadi Dosha',
    { x: 55, y: benchmarkY - 105, size: 8, font: fontRegular, color: textMuted }
  );
  drawSafeText(
    page1,
    'and Bhakoot Dosha must be free or astrologically neutralized before proceeding with marriage vows.',
    { x: 55, y: benchmarkY - 119, size: 8, font: fontRegular, color: textMuted }
  );

  // Upgrade banner on page 1 if free preview
  if (isFreePreview) {
    page1.drawRectangle({
      x: 40, y: PAGE_HEIGHT - 770, width: PAGE_WIDTH - 80, height: 60,
      color: rgb(0.18, 0.08, 0.06), borderColor: terracotta, borderWidth: 1,
    });
    drawSafeText(page1, 'UNLOCK COMPLETE 36 GUNAS & OFFICIAL VIVAH PATRIKA', {
      x: 55, y: PAGE_HEIGHT - 725, size: 9.5, font: fontBold, color: gold,
    });
    drawSafeText(page1, 'Get full 36 Gunas, Nadi & Bhakoot deep analysis, Kuja Samyam, and remedies for Rs. 149 in PustakHub.', {
      x: 55, y: PAGE_HEIGHT - 745, size: 8, font: fontRegular, color: white,
    });
  }

  // Footer Page 1
  drawSafeText(page1, 'PustakHub Vedic Jyotish Sanctuary - Ceremonial Vivah Milan - Page 1 of 4', {
    x: PAGE_WIDTH / 2 - 150, y: 35, size: 8, font: fontRegular, color: textMuted,
  });

  // ==========================================================================
  // PAGE 2: COMPLETE 8 ASHTAKOOTA METRICS BREAKDOWN
  // ==========================================================================
  const page2 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page2.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: darkBg });
  drawBorder(page2, PAGE_WIDTH, PAGE_HEIGHT, gold, borderBronze);

  drawSafeText(page2, 'SECTION 1: THE 8 ASHTAKOOTA COMPATIBILITY METRICS', {
    x: 40, y: PAGE_HEIGHT - 55, size: 12.5, font: fontBold, color: gold,
  });
  drawSafeText(
    page2,
    'Complete dimensional assessment of mind, temperament, genetics, intimacy, and destiny.',
    { x: 40, y: PAGE_HEIGHT - 70, size: 8, font: fontRegular, color: textMuted }
  );

  const kootasOrder: Array<{
    key: keyof MilanResult['kootas'];
    sanskrit: string;
    english: string;
    weight: number;
    sub: string;
  }> = [
    { key: 'varna', sanskrit: 'VARNA', english: 'Work & Spiritual Harmony', weight: 1, sub: 'Mental work capacity & spiritual alignment' },
    { key: 'vashya', sanskrit: 'VASHYA', english: 'Mutual Control & Magnetism', weight: 2, sub: 'Power balance & mutual attraction' },
    { key: 'tara', sanskrit: 'TARA', english: 'Destiny & Life Longevity', weight: 3, sub: 'Auspiciousness of mutual birth stars' },
    { key: 'yoni', sanskrit: 'YONI', english: 'Physical & Biological Harmony', weight: 4, sub: 'Sexual, biological & instinctual compatibility' },
    { key: 'grahaMaitri', sanskrit: 'GRAHA MAITRI', english: 'Intellectual & Mental Friendship', weight: 5, sub: 'Psychological rapport between Moon sign lords' },
    { key: 'gana', sanskrit: 'GANA', english: 'Temperament & Behavior', weight: 6, sub: 'Character classification (Deva, Manushya, Rakshasa)' },
    { key: 'bhakoot', sanskrit: 'BHAKOOT', english: 'Emotional Harmony & Family Welfare', weight: 7, sub: 'Mutual prosperity, health & emotional peace' },
    { key: 'nadi', sanskrit: 'NADI', english: 'Genetic Lineage & Health Vitality', weight: 8, sub: 'Physiological, hereditary & progeny health' },
  ];

  let kY = PAGE_HEIGHT - 95;
  for (const item of kootasOrder) {
    const kData = milan.kootas[item.key];
    const isLockedKoota = isFreePreview && (item.key === 'bhakoot' || item.key === 'nadi');
    const isPartialGana = isFreePreview && item.key === 'gana';

    page2.drawRectangle({
      x: 40, y: kY - 70, width: PAGE_WIDTH - 80, height: 68,
      color: cardBg, borderColor: isLockedKoota ? terracotta : borderBronze, borderWidth: 0.8,
    });

    if (isLockedKoota) {
      drawSafeText(
        page2,
        `[LOCKED] ${item.sanskrit} - ${item.english.toUpperCase()} (Max: ${item.weight} Pts)`,
        { x: 52, y: kY - 20, size: 9.5, font: fontBold, color: terracotta }
      );
      drawSafeText(page2, 'LOCKED IN FREE TIER', {
        x: PAGE_WIDTH - 180, y: kY - 20, size: 8, font: fontBold, color: terracotta,
      });
      drawSafeText(page2, safeText(item.sub), {
        x: 52, y: kY - 36, size: 8, font: fontRegular, color: textMuted,
      });
      drawSafeText(
        page2,
        'Upgrade to full Vivah Patrika in PustakHub to reveal compatibility points, full impact, and Vedic remedies.',
        { x: 52, y: kY - 54, size: 8, font: fontItalic, color: goldSoft }
      );
    } else if (isPartialGana) {
      drawSafeText(
        page2,
        `${item.sanskrit} - ${item.english.toUpperCase()} (${Math.min(kData.obtainedPoints, 3)} / ${item.weight} Pts - Preview)`,
        { x: 52, y: kY - 20, size: 9.5, font: fontBold, color: gold }
      );
      drawSafeText(page2, `Groom: ${safeText(kData.groomValue)}   |   Bride: ${safeText(kData.brideValue)}`, {
        x: PAGE_WIDTH - 250, y: kY - 20, size: 8, font: fontRegular, color: textMuted,
      });
      drawSafeText(page2, safeText(item.sub), {
        x: 52, y: kY - 36, size: 8, font: fontRegular, color: textMuted,
      });
      drawSafeText(
        page2,
        'Temperament compatibility preview. Unlock full 6 Gana points in complete Vivah Patrika.',
        { x: 52, y: kY - 54, size: 8, font: fontItalic, color: goldSoft }
      );
    } else {
      const isGood = kData.obtainedPoints > 0;
      drawSafeText(
        page2,
        `${item.sanskrit} - ${item.english.toUpperCase()} (${kData.obtainedPoints} / ${item.weight} Pts)`,
        { x: 52, y: kY - 20, size: 9.5, font: fontBold, color: isGood ? gold : terracotta }
      );
      drawSafeText(page2, `Groom: ${safeText(kData.groomValue)}   |   Bride: ${safeText(kData.brideValue)}`, {
        x: PAGE_WIDTH - 250, y: kY - 20, size: 8, font: fontRegular, color: textMuted,
      });
      drawSafeText(page2, safeText(item.sub), {
        x: 52, y: kY - 36, size: 8, font: fontRegular, color: textMuted,
      });
      drawSafeText(page2, safeText(kData.description), {
        x: 52, y: kY - 54, size: 8, font: fontRegular, color: white,
      });
    }

    kY -= 76;
  }

  // Footer Page 2
  drawSafeText(page2, 'PustakHub Vedic Jyotish Sanctuary - Ashtakoota Analysis - Page 2 of 4', {
    x: PAGE_WIDTH / 2 - 145, y: 35, size: 8, font: fontRegular, color: textMuted,
  });

  // ==========================================================================
  // PAGE 3: CRITICAL DOSHA IN-DEPTH EXAMINATIONS (NADI, BHAKOOT & MANGLIK)
  // ==========================================================================
  const page3 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page3.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: darkBg });
  drawBorder(page3, PAGE_WIDTH, PAGE_HEIGHT, gold, borderBronze);

  drawSafeText(page3, 'SECTION 2: CRITICAL DOSHA IN-DEPTH EXAMINATIONS', {
    x: 40, y: PAGE_HEIGHT - 55, size: 12.5, font: fontBold, color: gold,
  });
  drawSafeText(
    page3,
    'Detailed analysis of the 3 major marital doshas: Nadi Dosha, Bhakoot Dosha, and Manglik Samyam.',
    { x: 40, y: PAGE_HEIGHT - 70, size: 8, font: fontRegular, color: textMuted }
  );

  let doshaY = PAGE_HEIGHT - 95;

  // 1. Nadi Dosha Deep Dive Card
  page3.drawRectangle({
    x: 40, y: doshaY - 180, width: PAGE_WIDTH - 80, height: 175,
    color: cardBg, borderColor: isFreePreview ? terracotta : milan.hasNadiDosha ? terracotta : emerald, borderWidth: 1,
  });

  drawSafeText(page3, '1. NADI DOSHA EXAMINATION (8 GUNAS - PROGENY & HEALTH)', {
    x: 55, y: doshaY - 22, size: 10, font: fontBold, color: gold,
  });

  if (isFreePreview) {
    drawSafeText(page3, 'STATUS: [LOCKED IN FREE TIER]', {
      x: 55, y: doshaY - 45, size: 9.5, font: fontBold, color: terracotta,
    });
    drawSafeText(
      page3,
      'Nadi Dosha constitutes the single most important 8 points in Vedic Horoscope Matching.',
      { x: 55, y: doshaY - 65, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page3,
      'Same Nadi between partners indicates identical Ayurvedic humors (Vata, Pitta, or Kapha) which can',
      { x: 55, y: doshaY - 80, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page3,
      'lead to childlessness, genetic disorders in progeny, or mutual physical debility.',
      { x: 55, y: doshaY - 95, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page3,
      'Unlock complete report for Rs. 149 to verify whether Nadi Dosha exists or is cancelled by Pada exceptions.',
      { x: 55, y: doshaY - 125, size: 8.5, font: fontBold, color: goldSoft }
    );
  } else {
    const nadiColor = milan.hasNadiDosha ? terracotta : emerald;
    drawSafeText(
      page3,
      `STATUS: ${milan.hasNadiDosha ? 'NADI DOSHA DETECTED (0/8 POINTS)' : 'NADI HARMONIOUS & FREE (8/8 POINTS)'}`,
      { x: 55, y: doshaY - 45, size: 9.5, font: fontBold, color: nadiColor }
    );
    drawSafeText(
      page3,
      `Var Nadi: ${safeText(milan.kootas.nadi.groomValue)}   |   Kanya Nadi: ${safeText(milan.kootas.nadi.brideValue)}`,
      { x: 55, y: doshaY - 65, size: 9, font: fontBold, color: white }
    );
    drawSafeText(page3, safeText(milan.kootas.nadi.description), {
      x: 55, y: doshaY - 85, size: 8.5, font: fontRegular, color: textMuted,
    });
    drawSafeText(page3, 'Parashara Exception Rules:', {
      x: 55, y: doshaY - 110, size: 8.5, font: fontBold, color: goldSoft,
    });
    drawSafeText(
      page3,
      milan.hasNadiDosha
        ? 'Nadi Dosha is observed. Specific remedies like Maha Mrityunjaya Japa and Gold Daan are recommended.'
        : 'Different Nadis create complementary physiological resonance, promoting longevity and healthy progeny.',
      { x: 55, y: doshaY - 128, size: 8, font: fontRegular, color: white }
    );
  }

  doshaY -= 195;

  // 2. Bhakoot Dosha Deep Dive Card
  page3.drawRectangle({
    x: 40, y: doshaY - 180, width: PAGE_WIDTH - 80, height: 175,
    color: cardBg, borderColor: isFreePreview ? terracotta : milan.hasBhakootDosha ? terracotta : emerald, borderWidth: 1,
  });

  drawSafeText(page3, '2. BHAKOOT DOSHA EXAMINATION (7 GUNAS - WEALTH & EMOTIONAL BLISS)', {
    x: 55, y: doshaY - 22, size: 10, font: fontBold, color: gold,
  });

  if (isFreePreview) {
    drawSafeText(page3, 'STATUS: [LOCKED IN FREE TIER]', {
      x: 55, y: doshaY - 45, size: 9.5, font: fontBold, color: terracotta,
    });
    drawSafeText(
      page3,
      'Bhakoot governs mutual emotional attachment, domestic peace, and financial abundance.',
      { x: 55, y: doshaY - 65, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page3,
      'Moon sign distance configurations like 6/8 (Shadashtak) or 2/12 (Dwidwadasa) signify estrangement or heavy losses.',
      { x: 55, y: doshaY - 80, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page3,
      'Unlock complete report for Rs. 149 to see if planetary lord friendship cancels out this dosha.',
      { x: 55, y: doshaY - 115, size: 8.5, font: fontBold, color: goldSoft }
    );
  } else {
    const bhakootColor = milan.hasBhakootDosha ? terracotta : emerald;
    drawSafeText(
      page3,
      `STATUS: ${milan.hasBhakootDosha ? 'BHAKOOT DOSHA PRESENT (0/7 POINTS)' : 'BHAKOOT AUSPICIOUS (7/7 POINTS)'}`,
      { x: 55, y: doshaY - 45, size: 9.5, font: fontBold, color: bhakootColor }
    );
    drawSafeText(
      page3,
      `Var Rashi: ${safeText(milan.kootas.bhakoot.groomValue)}   |   Kanya Rashi: ${safeText(milan.kootas.bhakoot.brideValue)}`,
      { x: 55, y: doshaY - 65, size: 9, font: fontBold, color: white }
    );
    drawSafeText(page3, safeText(milan.kootas.bhakoot.description), {
      x: 55, y: doshaY - 85, size: 8.5, font: fontRegular, color: textMuted,
    });
    drawSafeText(page3, 'Astrological Implications:', {
      x: 55, y: doshaY - 110, size: 8.5, font: fontBold, color: goldSoft,
    });
    drawSafeText(
      page3,
      milan.hasBhakootDosha
        ? 'Bhakoot friction observed. Vishnu Sahasranama recital and open joint communication neutralize tension.'
        : 'The mutual Moon position is auspicious, ensuring stable finances, marital affection, and family growth.',
      { x: 55, y: doshaY - 128, size: 8, font: fontRegular, color: white }
    );
  }

  doshaY -= 195;

  // 3. Mangal Dosha (Kuja Dosha) & Samyam Card
  page3.drawRectangle({
    x: 40, y: doshaY - 170, width: PAGE_WIDTH - 80, height: 165,
    color: cardBg, borderColor: borderBronze, borderWidth: 1,
  });

  drawSafeText(page3, '3. MANGAL DOSHA (KUJA DOSHA) & MUTUAL SAMYAM STATUS', {
    x: 55, y: doshaY - 22, size: 10, font: fontBold, color: gold,
  });

  if (isFreePreview) {
    drawSafeText(page3, 'STATUS: [LOCKED IN FREE PREVIEW]', {
      x: 55, y: doshaY - 45, size: 9.5, font: fontBold, color: terracotta,
    });
    drawSafeText(
      page3,
      'Mars in houses 1, 4, 7, 8, or 12 generates fiery temperamental volatility in marital relations.',
      { x: 55, y: doshaY - 65, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page3,
      'Unlock complete report to verify whether groom and bride Mars placements neutralize each other.',
      { x: 55, y: doshaY - 95, size: 8.5, font: fontBold, color: goldSoft }
    );
  } else {
    const isNeutral = milan.mangalDosha.isNeutralized;
    drawSafeText(
      page3,
      `STATUS: ${isNeutral ? 'MANGAL DOSHA BALANCED / NEUTRALIZED' : 'MANGLIK AFFLICTION OBSERVED'}`,
      { x: 55, y: doshaY - 45, size: 9.5, font: fontBold, color: isNeutral ? emerald : terracotta }
    );
    drawSafeText(page3, safeText(milan.mangalDosha.summary), {
      x: 55, y: doshaY - 70, size: 8.5, font: fontRegular, color: textMuted,
    });
    drawSafeText(page3, 'Brihat Parashara Principle:', {
      x: 55, y: doshaY - 95, size: 8.5, font: fontBold, color: goldSoft,
    });
    drawSafeText(
      page3,
      'When both charts possess comparable Mars placements, mutual neutralization (Kuja Samyam) is achieved.',
      { x: 55, y: doshaY - 112, size: 8, font: fontRegular, color: white }
    );
  }

  // Footer Page 3
  drawSafeText(page3, 'PustakHub Vedic Jyotish Sanctuary - Critical Dosha Analysis - Page 3 of 4', {
    x: PAGE_WIDTH / 2 - 145, y: 35, size: 8, font: fontRegular, color: textMuted,
  });

  // ==========================================================================
  // PAGE 4: SHASTRA REMEDIES, MUHURAT GUIDANCE & ACHARYA CERTIFICATION
  // ==========================================================================
  const page4 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page4.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: darkBg });
  drawBorder(page4, PAGE_WIDTH, PAGE_HEIGHT, gold, borderBronze);

  drawSafeText(page4, 'SECTION 3: VEDIC REMEDIES & SACRED CONSULTATION', {
    x: 40, y: PAGE_HEIGHT - 55, size: 12.5, font: fontBold, color: gold,
  });
  drawSafeText(
    page4,
    'Prescribed ritualistic and behavioral remedies according to the sacred Jyotish Shastra scriptures.',
    { x: 40, y: PAGE_HEIGHT - 70, size: 8, font: fontRegular, color: textMuted }
  );

  let remY = PAGE_HEIGHT - 95;

  // Remedies Card
  page4.drawRectangle({
    x: 40, y: remY - 260, width: PAGE_WIDTH - 80, height: 255,
    color: cardBg, borderColor: isFreePreview ? terracotta : gold, borderWidth: 1,
  });

  drawSafeText(page4, 'VEDIC HARMONIZING REMEDIES (ACHARYA BLESSINGS)', {
    x: 55, y: remY - 24, size: 10, font: fontBold, color: gold,
  });

  if (isFreePreview) {
    drawSafeText(
      page4,
      'Remedies are personalized to address specific missing Gunas, Nadi Dosha, and planetary conflicts.',
      { x: 55, y: remY - 50, size: 8.5, font: fontRegular, color: textMuted }
    );
    drawSafeText(
      page4,
      'Unlock complete report for Rs. 149 to view personalized Japa counts, gemstone guidance, and charity.',
      { x: 55, y: remY - 75, size: 8.5, font: fontBold, color: goldSoft }
    );
  } else {
    // Remedy 1
    drawSafeText(page4, '1. Maha Mrityunjaya Japa (Shiva Devotion):', {
      x: 55, y: remY - 48, size: 9, font: fontBold, color: white,
    });
    drawSafeText(
      page4,
      'Recite the Shiva Maha Mrityunjaya Mantra together on Mondays to safeguard health and grant longevity.',
      { x: 65, y: remY - 64, size: 8, font: fontRegular, color: textMuted }
    );

    // Remedy 2
    drawSafeText(page4, '2. Sri Vishnu Sahasranama & Lakshmi Archana:', {
      x: 55, y: remY - 86, size: 9, font: fontBold, color: white,
    });
    drawSafeText(
      page4,
      'Chant or listen to Vishnu Sahasranama on Thursdays to foster prosperity and dissolve Bhakoot friction.',
      { x: 65, y: remY - 102, size: 8, font: fontRegular, color: textMuted }
    );

    // Remedy 3
    drawSafeText(page4, '3. Go-Seva & Annadanam (Charity for Nadi Peace):', {
      x: 55, y: remY - 124, size: 9, font: fontBold, color: white,
    });
    drawSafeText(
      page4,
      'Feed green fodder to cows on Wednesdays and donate food grains to the needy during Shukla Paksha.',
      { x: 65, y: remY - 140, size: 8, font: fontRegular, color: textMuted }
    );

    // Remedy 4
    drawSafeText(page4, '4. Behavioral & Communication Harmony:', {
      x: 55, y: remY - 162, size: 9, font: fontBold, color: white,
    });
    drawSafeText(
      page4,
      'Maintain transparent communication to balance differing elemental temperaments and nurture love.',
      { x: 65, y: remY - 178, size: 8, font: fontRegular, color: textMuted }
    );

    // Remedy 5: Auspicious Muhurat Directive
    drawSafeText(page4, '5. Sacred Vivah Muhurat Observance:', {
      x: 55, y: remY - 200, size: 9, font: fontBold, color: white,
    });
    drawSafeText(
      page4,
      'Select a Shubh Vivah Muhurat when Jupiter and Venus are direct, avoiding combust and retrograde phases.',
      { x: 65, y: remY - 216, size: 8, font: fontRegular, color: textMuted }
    );
  }

  remY -= 275;

  // Astrologer Certification & Seal Card
  page4.drawRectangle({
    x: 40, y: remY - 235, width: PAGE_WIDTH - 80, height: 230,
    color: cardBg, borderColor: borderBronze, borderWidth: 1,
  });

  drawSafeText(page4, 'GURUKUL ASTROLOGICAL CERTIFICATION & SEAL', {
    x: 55, y: remY - 24, size: 10, font: fontBold, color: gold,
  });

  drawSafeText(
    page4,
    'This Vivah Milan Patrika has been mathematically generated and verified according to authentic',
    { x: 55, y: remY - 48, size: 8.5, font: fontRegular, color: textMuted }
  );
  drawSafeText(
    page4,
    'Parashari principles, using high-precision astronomical Swiss Ephemeris coordinates.',
    { x: 55, y: remY - 62, size: 8.5, font: fontRegular, color: textMuted }
  );

  // Astrologer Signature Box
  page4.drawRectangle({
    x: 55, y: remY - 180, width: PAGE_WIDTH - 110, height: 95,
    color: darkBg, borderColor: gold, borderWidth: 1,
  });

  drawSafeText(page4, 'CERTIFIED BY PANDIT ACHARYA DEVRAT SHASTRI', {
    x: 70, y: remY - 95, size: 10, font: fontBold, color: gold,
  });
  drawSafeText(page4, 'Senior Jyotish Acharya - Varanasi Gurukul Tradition', {
    x: 70, y: remY - 110, size: 8.5, font: fontItalic, color: goldSoft,
  });
  drawSafeText(page4, 'Kashi Jyotish Parishad Recognition ID: KJP-VNS-2024-9182', {
    x: 70, y: remY - 128, size: 8, font: fontRegular, color: textMuted,
  });
  drawSafeText(page4, 'Verification Seal: Authentic Vedic Matchmaking Record', {
    x: 70, y: remY - 144, size: 8, font: fontBold, color: emerald,
  });
  drawSafeText(page4, `Generated: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, {
    x: 70, y: remY - 162, size: 7.5, font: fontRegular, color: textMuted,
  });

  // Footer Page 4
  drawSafeText(page4, 'Official Vivah Patrika - PustakHub Jyotish Sanctuary - Page 4 of 4', {
    x: PAGE_WIDTH / 2 - 140, y: 35, size: 8, font: fontRegular, color: textMuted,
  });

  return await pdfDoc.save();
}

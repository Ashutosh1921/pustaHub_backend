/**
 * High-Precision Vedic Ashtakoota Milan (36 Guna Horoscope Matching Engine)
 * Derived from classical Parashari Jyotish principles & Brihat Parashara Hora Shastra.
 */

import { generateVedicKundli, BirthDetails, KundliReportData } from './vedicKundli';

export interface KootaScore {
  name: string;
  sanskritName: string;
  maxPoints: number;
  obtainedPoints: number;
  description: string;
  isFavorable: boolean;
  groomValue: string;
  brideValue: string;
}

export interface MilanResult {
  groomName: string;
  brideName: string;
  groomMoonSign: string;
  groomNakshatra: string;
  groomPada: number;
  brideMoonSign: string;
  brideNakshatra: string;
  bridePada: number;
  totalPoints: number;
  maxPoints: number;
  percentage: number;
  verdict: 'DIVINE' | 'EXCELLENT' | 'FAVORABLE' | 'CAUTION';
  verdictTitle: string;
  verdictMessage: string;
  kootas: {
    varna: KootaScore;
    vashya: KootaScore;
    tara: KootaScore;
    yoni: KootaScore;
    grahaMaitri: KootaScore;
    gana: KootaScore;
    bhakoot: KootaScore;
    nadi: KootaScore;
  };
  hasNadiDosha: boolean;
  hasBhakootDosha: boolean;
  mangalDosha: {
    groomIsManglik: boolean;
    brideIsManglik: boolean;
    isNeutralized: boolean;
    summary: string;
  };
}

// 27 Nakshatras list
const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

// 1. Varna: Brahmin (4) > Kshatriya (3) > Vaishya (2) > Shudra (1)
// Signs: Cancer, Scorpio, Pisces = Brahmin; Aries, Leo, Sag = Kshatriya; Taurus, Virgo, Cap = Vaishya; Gemini, Libra, Aqua = Shudra
function calculateVarna(groomRashi: number, brideRashi: number): { score: number; groomVarna: string; brideVarna: string; desc: string } {
  const getVarnaInfo = (rashi: number) => {
    if ([4, 8, 12].includes(rashi)) return { name: 'Brahmin (Spiritual)', rank: 4 };
    if ([1, 5, 9].includes(rashi)) return { name: 'Kshatriya (Leader)', rank: 3 };
    if ([2, 6, 10].includes(rashi)) return { name: 'Vaishya (Commercial)', rank: 2 };
    return { name: 'Shudra (Artisan/Service)', rank: 1 };
  };

  const g = getVarnaInfo(groomRashi);
  const b = getVarnaInfo(brideRashi);
  const score = g.rank >= b.rank ? 1 : 0;
  const desc = score === 1
    ? 'Harmonious spiritual alignment and mutual professional respect.'
    : 'Subtle disparity in natural inclinations; conscious empathy balances differences.';
  return { score, groomVarna: g.name, brideVarna: b.name, desc };
}

// 2. Vashya (2 pts)
function calculateVashya(groomRashi: number, brideRashi: number): { score: number; groomGroup: string; brideGroup: string; desc: string } {
  const getVashyaGroup = (r: number) => {
    if ([1, 2].includes(r)) return 'Chatushpada (Quadruped)';
    if ([3, 6, 7, 11].includes(r)) return 'Manava (Human)';
    if ([4, 12].includes(r)) return 'Jalachara (Water)';
    if (r === 5) return 'Vanachara (Wild)';
    if (r === 8) return 'Keeta (Insect)';
    if (r === 9) return 'Manava / Chatushpada';
    return 'Jalachara / Chatushpada';
  };

  const g = getVashyaGroup(groomRashi);
  const b = getVashyaGroup(brideRashi);

  let score = 0;
  if (g === b) score = 2;
  else if (groomRashi === 5 && [1, 2, 9].includes(brideRashi)) score = 1; // Lion controls herbivore
  else if ([3, 6, 7, 11].includes(groomRashi) && [1, 2, 4, 12].includes(brideRashi)) score = 1;
  else if (groomRashi === 8 || brideRashi === 8) score = 0.5; // Scorpio
  else score = 1;

  const desc = score >= 1.5
    ? 'Strong magnetic attraction and spontaneous mutual affection.'
    : score === 1
    ? 'Moderate natural attraction; emotional bonding deepens through shared goals.'
    : 'Subtle will conflicts; patience and sweet speech bring natural harmony.';

  return { score, groomGroup: g, brideGroup: b, desc };
}

// 3. Tara (3 pts) - Destiny & Fortune
function calculateTara(groomNakIdx: number, brideNakIdx: number): { score: number; groomTara: string; brideTara: string; desc: string } {
  const taraNames = [
    'Janma (Body)', 'Sampat (Prosperity)', 'Vipat (Hurdle)',
    'Kshema (Well-being)', 'Pratyak (Obstacle)', 'Sadhana (Success)',
    'Naidhana (Danger)', 'Mitra (Friend)', 'Paramamitra (Intimate Friend)'
  ];

  // Groom to Bride
  const diffGtoB = ((brideNakIdx - groomNakIdx + 27) % 9) + 1;
  // Bride to Groom
  const diffBtoG = ((groomNakIdx - brideNakIdx + 27) % 9) + 1;

  const auspiciousTaras = [2, 4, 6, 8, 9];
  const gAuspicious = auspiciousTaras.includes(diffGtoB);
  const bAuspicious = auspiciousTaras.includes(diffBtoG);

  let score = 0;
  if (gAuspicious && bAuspicious) score = 3;
  else if (gAuspicious || bAuspicious) score = 1.5;
  else score = 0;

  const desc = score === 3
    ? 'Auspicious mutual destiny promoting joint prosperity, health, and good fortune.'
    : score === 1.5
    ? 'Balanced destiny; neutralizes major planetary hurdles over time.'
    : 'Karmic tests in health and finance; remedial chanting enhances longevity.';

  return {
    score,
    groomTara: taraNames[diffGtoB - 1],
    brideTara: taraNames[diffBtoG - 1],
    desc,
  };
}

// 4. Yoni (4 pts) - Biological & Intimate Harmony (14 animal totems)
const YONI_MAP: Record<number, { animal: string; gender: string }> = {
  0: { animal: 'Horse', gender: 'M' },
  1: { animal: 'Elephant', gender: 'M' },
  2: { animal: 'Sheep', gender: 'F' },
  3: { animal: 'Serpent', gender: 'M' },
  4: { animal: 'Serpent', gender: 'F' },
  5: { animal: 'Dog', gender: 'F' },
  6: { animal: 'Cat', gender: 'F' },
  7: { animal: 'Sheep', gender: 'M' },
  8: { animal: 'Cat', gender: 'M' },
  9: { animal: 'Rat', gender: 'M' },
  10: { animal: 'Rat', gender: 'F' },
  11: { animal: 'Cow', gender: 'M' },
  12: { animal: 'Buffalo', gender: 'F' },
  13: { animal: 'Tiger', gender: 'F' },
  14: { animal: 'Buffalo', gender: 'M' },
  15: { animal: 'Tiger', gender: 'M' },
  16: { animal: 'Hare', gender: 'F' },
  17: { animal: 'Hare', gender: 'M' },
  18: { animal: 'Dog', gender: 'M' },
  19: { animal: 'Monkey', gender: 'M' },
  20: { animal: 'Mongoose', gender: 'M' },
  21: { animal: 'Monkey', gender: 'F' },
  22: { animal: 'Lion', gender: 'F' },
  23: { animal: 'Horse', gender: 'F' },
  24: { animal: 'Lion', gender: 'M' },
  25: { animal: 'Cow', gender: 'F' },
  26: { animal: 'Elephant', gender: 'F' },
};

// Sworn enemy pairs
const SWORN_ENEMIES: Record<string, string> = {
  Horse: 'Buffalo', Buffalo: 'Horse',
  Elephant: 'Lion', Lion: 'Elephant',
  Sheep: 'Monkey', Monkey: 'Sheep',
  Serpent: 'Mongoose', Mongoose: 'Serpent',
  Dog: 'Hare', Hare: 'Dog',
  Cat: 'Rat', Rat: 'Cat',
  Cow: 'Tiger', Tiger: 'Cow',
};

function calculateYoni(gNak: number, bNak: number): { score: number; gAnimal: string; bAnimal: string; desc: string } {
  const gY = YONI_MAP[gNak] || { animal: 'Horse', gender: 'M' };
  const bY = YONI_MAP[bNak] || { animal: 'Horse', gender: 'F' };

  let score = 2; // neutral base
  if (gY.animal === bY.animal) {
    score = 4;
  } else if (SWORN_ENEMIES[gY.animal] === bY.animal) {
    score = 0;
  } else {
    // Friendly pairs
    const friendlyGroups = [
      ['Horse', 'Elephant', 'Sheep'],
      ['Cow', 'Buffalo', 'Hare'],
      ['Dog', 'Cat', 'Monkey'],
      ['Tiger', 'Lion', 'Mongoose']
    ];
    const isFriendly = friendlyGroups.some(grp => grp.includes(gY.animal) && grp.includes(bY.animal));
    score = isFriendly ? 3 : 2;
  }

  const desc = score >= 3
    ? 'Supreme natural resonance, deep physiological harmony and intimate affection.'
    : score === 2
    ? 'Moderate physical compatibility; understanding and affection build warmth.'
    : 'Instinctual contrast in nature; patience and tender companionship recommended.';

  return { score, gAnimal: `${gY.animal} (${gY.gender})`, bAnimal: `${bY.animal} (${bY.gender})`, desc };
}

// 5. Graha Maitri (5 pts) - Planetary Friendship between Moon Sign Lords
const RASHI_LORDS: Record<number, string> = {
  1: 'Mars', 2: 'Venus', 3: 'Mercury', 4: 'Moon',
  5: 'Sun', 6: 'Mercury', 7: 'Venus', 8: 'Mars',
  9: 'Jupiter', 10: 'Saturn', 11: 'Saturn', 12: 'Jupiter'
};

const PLANETARY_RELATIONSHIPS: Record<string, { friends: string[]; neutrals: string[]; enemies: string[] }> = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], neutrals: ['Mercury'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], neutrals: ['Mars', 'Jupiter', 'Venus', 'Saturn'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], neutrals: ['Venus', 'Saturn'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], neutrals: ['Mars', 'Jupiter', 'Saturn'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], neutrals: ['Saturn'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], neutrals: ['Mars', 'Jupiter'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], neutrals: ['Jupiter'], enemies: ['Sun', 'Moon', 'Mars'] },
};

function calculateGrahaMaitri(gRashi: number, bRashi: number): { score: number; gLord: string; bLord: string; desc: string } {
  const gLord = RASHI_LORDS[gRashi];
  const bLord = RASHI_LORDS[bRashi];

  if (gLord === bLord) {
    return {
      score: 5,
      gLord,
      bLord,
      desc: 'Shared planetary lord fosters extraordinary mental sync, mutual intellect, and effortless friendship.'
    };
  }

  const gRel = PLANETARY_RELATIONSHIPS[gLord];
  const bRel = PLANETARY_RELATIONSHIPS[bLord];

  const gToB = gRel.friends.includes(bLord) ? 'F' : gRel.neutrals.includes(bLord) ? 'N' : 'E';
  const bToG = bRel.friends.includes(gLord) ? 'F' : bRel.neutrals.includes(gLord) ? 'N' : 'E';

  let score = 1;
  if (gToB === 'F' && bToG === 'F') score = 5;
  else if ((gToB === 'F' && bToG === 'N') || (gToB === 'N' && bToG === 'F')) score = 4;
  else if (gToB === 'N' && bToG === 'N') score = 3;
  else if ((gToB === 'F' && bToG === 'E') || (gToB === 'E' && bToG === 'F')) score = 1;
  else if ((gToB === 'N' && bToG === 'E') || (gToB === 'E' && bToG === 'N')) score = 0.5;
  else score = 0;

  const desc = score >= 4
    ? 'Intellectual friendship and spontaneous psychological accord between partners.'
    : score >= 3
    ? 'Constructive companionship; mutual views align smoothly on important decisions.'
    : 'Different life viewpoints; transparent open dialogue creates understanding.';

  return { score, gLord, bLord, desc };
}

// 6. Gana (6 pts) - Temperament (Deva, Manushya, Rakshasa)
const DEVA_NAKSHATRAS = [0, 4, 6, 7, 12, 14, 16, 21, 26]; // Ashwini, Mriga, Punarvasu, Pushya, Hasta, Swati, Anuradha, Shravana, Revati
const MANUSHYA_NAKSHATRAS = [1, 3, 5, 10, 11, 19, 20, 24, 25]; // Bharani, Rohini, Ardra, Purva/Uttara Phalguni, Purva/Uttara Ashadha, Purva/Uttara Bhadrapada
// Remainder are Rakshasa: Krittika(2), Ashlesha(8), Magha(9), Chitra(13), Vishakha(15), Jyeshtha(17), Mula(18), Dhanishta(22), Shatabhisha(23)

function calculateGana(gNak: number, bNak: number): { score: number; gGana: string; bGana: string; desc: string } {
  const getGana = (idx: number) => {
    if (DEVA_NAKSHATRAS.includes(idx)) return 'Deva (Divine/Peaceful)';
    if (MANUSHYA_NAKSHATRAS.includes(idx)) return 'Manushya (Practical/Human)';
    return 'Rakshasa (Fierce/Dynamic)';
  };

  const gG = getGana(gNak);
  const bG = getGana(bNak);

  let score = 0;
  if (gG === bG) {
    score = 6;
  } else if ((gG.startsWith('Deva') && bG.startsWith('Manushya')) || (gG.startsWith('Manushya') && bG.startsWith('Deva'))) {
    score = 5;
  } else if (gG.startsWith('Rakshasa') && bG.startsWith('Deva')) {
    score = 1;
  } else if (gG.startsWith('Deva') && bG.startsWith('Rakshasa')) {
    score = 0;
  } else {
    score = 0;
  }

  const desc = score >= 5
    ? 'Compatible emotional wavelengths, shared moral values, and harmonious temperaments.'
    : score >= 1
    ? 'Complementary emotional energies; mutual patience softens differing reactions.'
    : 'Contrasting temperaments (Gana Dosha); mutual gentleness and meditation recommended.';

  return { score, gGana: gG, bGana: bG, desc };
}

// 7. Bhakoot (7 pts) - Family Prosperity & Health
function calculateBhakoot(gRashi: number, bRashi: number): { score: number; hasDosha: boolean; desc: string } {
  const diff = ((bRashi - gRashi + 12) % 12) + 1;

  // Good placements: 1/1, 1/7, 3/11, 4/10
  // Dosha placements: 2/12 (Dwidwadasa), 6/8 (Shadastaka), 9/5 (Navapancham)
  let score = 7;
  let hasDosha = false;

  if ([2, 12].includes(diff)) {
    score = 0;
    hasDosha = true;
  } else if ([6, 8].includes(diff)) {
    score = 0;
    hasDosha = true;
  } else if ([5, 9].includes(diff)) {
    // If Moon lords are identical or friendly, dosha is cancelled
    const gLord = RASHI_LORDS[gRashi];
    const bLord = RASHI_LORDS[bRashi];
    if (gLord === bLord) {
      score = 7;
      hasDosha = false;
    } else {
      score = 0;
      hasDosha = true;
    }
  }

  const desc = !hasDosha
    ? 'Favorable planetary alignment ensuring domestic tranquility, longevity, and family growth.'
    : 'Bhakoot Dosha observed. Joint financial budgeting, mutual health consciousness, and Vishnu worship alleviate stress.';

  return { score, hasDosha, desc };
}

// 8. Nadi (8 pts) - Genetic & Progeny Harmony
// Aadi (Vata): 0, 5, 6, 11, 12, 17, 18, 23, 24
// Madhya (Pitta): 1, 4, 7, 10, 13, 16, 19, 22, 25
// Antya (Kapha): 2, 3, 8, 9, 14, 15, 20, 21, 26
const AADI_NAKS = [0, 5, 6, 11, 12, 17, 18, 23, 24];
const MADHYA_NAKS = [1, 4, 7, 10, 13, 16, 19, 22, 25];

function calculateNadi(gNak: number, bNak: number, gRashi: number, bRashi: number): { score: number; gNadi: string; bNadi: string; hasDosha: boolean; desc: string } {
  const getNadi = (idx: number) => {
    if (AADI_NAKS.includes(idx)) return 'Aadi (Vata / Nerve Energy)';
    if (MADHYA_NAKS.includes(idx)) return 'Madhya (Pitta / Metabolic Energy)';
    return 'Antya (Kapha / Immune Energy)';
  };

  const gN = getNadi(gNak);
  const bN = getNadi(bNak);

  let score = 8;
  let hasDosha = false;

  if (gN === bN) {
    // Check classical cancellation: same Nakshatra with different signs, or different Nakshatra with same sign
    if (gRashi !== bRashi || gNak !== bNak) {
      score = 8;
      hasDosha = false;
    } else {
      score = 0;
      hasDosha = true;
    }
  }

  const desc = !hasDosha
    ? 'Exceptional biological, genetic, and energetic harmony fostering healthy progeny and vitality.'
    : 'Same energetic polarity (Nadi Dosha). Mahamrityunjaya Japa, gold donation, and charity balance bio-energies.';

  return { score, gNadi: gN, bNadi: bN, hasDosha, desc };
}

/**
 * Main Ashtakoota Milan Function
 */
export function matchKundlis(groomDetails: BirthDetails, brideDetails: BirthDetails): MilanResult {
  const groomKundli: KundliReportData = generateVedicKundli(groomDetails);
  const brideKundli: KundliReportData = generateVedicKundli(brideDetails);

  const gRashi = groomKundli.moonRashiNumber;
  const bRashi = brideKundli.moonRashiNumber;

  const gNakIdx = NAKSHATRAS.indexOf(groomKundli.janmaNakshatra);
  const bNakIdx = NAKSHATRAS.indexOf(brideKundli.janmaNakshatra);

  const safeGNakIdx = gNakIdx >= 0 ? gNakIdx : 0;
  const safeBNakIdx = bNakIdx >= 0 ? bNakIdx : 0;

  // 1. Varna
  const varnaRes = calculateVarna(gRashi, bRashi);
  // 2. Vashya
  const vashyaRes = calculateVashya(gRashi, bRashi);
  // 3. Tara
  const taraRes = calculateTara(safeGNakIdx, safeBNakIdx);
  // 4. Yoni
  const yoniRes = calculateYoni(safeGNakIdx, safeBNakIdx);
  // 5. Graha Maitri
  const grahaRes = calculateGrahaMaitri(gRashi, bRashi);
  // 6. Gana
  const ganaRes = calculateGana(safeGNakIdx, safeBNakIdx);
  // 7. Bhakoot
  const bhakootRes = calculateBhakoot(gRashi, bRashi);
  // 8. Nadi
  const nadiRes = calculateNadi(safeGNakIdx, safeBNakIdx, gRashi, bRashi);

  const totalPoints =
    varnaRes.score +
    vashyaRes.score +
    taraRes.score +
    yoniRes.score +
    grahaRes.score +
    ganaRes.score +
    bhakootRes.score +
    nadiRes.score;

  const percentage = Math.round((totalPoints / 36) * 100);

  // Verdict logic
  let verdict: 'DIVINE' | 'EXCELLENT' | 'FAVORABLE' | 'CAUTION' = 'FAVORABLE';
  let verdictTitle = 'Favorable Match (Madhyam Vivah)';
  let verdictMessage = 'Meets the sacred threshold of 18 Gunas. Marriage is astrologically recommended with mutual understanding.';

  if (totalPoints >= 31) {
    verdict = 'DIVINE';
    verdictTitle = 'Divine Match (Ati Uttam)';
    verdictMessage = 'An extraordinarily auspicious union blessed with deep devotion, enduring harmony, and prosperity.';
  } else if (totalPoints >= 24) {
    verdict = 'EXCELLENT';
    verdictTitle = 'Highly Auspicious Match (Uttam Vivah)';
    verdictMessage = 'Strong intellectual, psychological, and domestic alignment. Auspicious for lifelong companionship.';
  } else if (totalPoints < 18) {
    verdict = 'CAUTION';
    verdictTitle = 'Remedial Match (Alp Guna)';
    verdictMessage = 'Falls below the traditional 18-Guna benchmark. In-depth personal horoscope examination and remedial Pujas recommended.';
  }

  // Manglik Check
  const gManglik = groomKundli.doshas.mangalDosha.hasDosha;
  const bManglik = brideKundli.doshas.mangalDosha.hasDosha;
  const isNeutralized = (gManglik && bManglik) || (!gManglik && !bManglik);

  let mangalSummary = '';
  if (!gManglik && !bManglik) {
    mangalSummary = 'Neither chart has Mangal Dosha. Peaceful energetic harmony.';
  } else if (gManglik && bManglik) {
    mangalSummary = 'Both individuals possess Mangal Dosha. Classical Manglik Samyam applies (mutual cancellation of dosha).';
  } else {
    const who = gManglik ? groomDetails.fullName : brideDetails.fullName;
    mangalSummary = `Kuja Dosha observed in ${who}'s chart. Pre-marital Kumbh Vivah or Hanuman worship is recommended.`;
  }

  return {
    groomName: groomDetails.fullName,
    brideName: brideDetails.fullName,
    groomMoonSign: groomKundli.moonRashiName,
    groomNakshatra: groomKundli.janmaNakshatra,
    groomPada: groomKundli.janmaNakshatraPada,
    brideMoonSign: brideKundli.moonRashiName,
    brideNakshatra: brideKundli.janmaNakshatra,
    bridePada: brideKundli.janmaNakshatraPada,
    totalPoints,
    maxPoints: 36,
    percentage,
    verdict,
    verdictTitle,
    verdictMessage,
    kootas: {
      varna: {
        name: 'Varna',
        sanskritName: 'वर्ण',
        maxPoints: 1,
        obtainedPoints: varnaRes.score,
        description: varnaRes.desc,
        isFavorable: varnaRes.score === 1,
        groomValue: varnaRes.groomVarna,
        brideValue: varnaRes.brideVarna,
      },
      vashya: {
        name: 'Vashya',
        sanskritName: 'वश्य',
        maxPoints: 2,
        obtainedPoints: vashyaRes.score,
        description: vashyaRes.desc,
        isFavorable: vashyaRes.score >= 1.5,
        groomValue: vashyaRes.groomGroup,
        brideValue: vashyaRes.brideGroup,
      },
      tara: {
        name: 'Tara',
        sanskritName: 'तारा',
        maxPoints: 3,
        obtainedPoints: taraRes.score,
        description: taraRes.desc,
        isFavorable: taraRes.score >= 1.5,
        groomValue: taraRes.groomTara,
        brideValue: taraRes.brideTara,
      },
      yoni: {
        name: 'Yoni',
        sanskritName: 'योनि',
        maxPoints: 4,
        obtainedPoints: yoniRes.score,
        description: yoniRes.desc,
        isFavorable: yoniRes.score >= 2,
        groomValue: yoniRes.gAnimal,
        brideValue: yoniRes.bAnimal,
      },
      grahaMaitri: {
        name: 'Graha Maitri',
        sanskritName: 'ग्रह मैत्री',
        maxPoints: 5,
        obtainedPoints: grahaRes.score,
        description: grahaRes.desc,
        isFavorable: grahaRes.score >= 3,
        groomValue: grahaRes.gLord,
        brideValue: grahaRes.bLord,
      },
      gana: {
        name: 'Gana',
        sanskritName: 'गण',
        maxPoints: 6,
        obtainedPoints: ganaRes.score,
        description: ganaRes.desc,
        isFavorable: ganaRes.score >= 4,
        groomValue: ganaRes.gGana,
        brideValue: ganaRes.bGana,
      },
      bhakoot: {
        name: 'Bhakoot',
        sanskritName: 'भकूट',
        maxPoints: 7,
        obtainedPoints: bhakootRes.score,
        description: bhakootRes.desc,
        isFavorable: bhakootRes.score === 7,
        groomValue: groomKundli.moonRashiName,
        brideValue: brideKundli.moonRashiName,
      },
      nadi: {
        name: 'Nadi',
        sanskritName: 'नाड़ी',
        maxPoints: 8,
        obtainedPoints: nadiRes.score,
        description: nadiRes.desc,
        isFavorable: !nadiRes.hasDosha,
        groomValue: nadiRes.gNadi,
        brideValue: nadiRes.bNadi,
      },
    },
    hasNadiDosha: nadiRes.hasDosha,
    hasBhakootDosha: bhakootRes.hasDosha,
    mangalDosha: {
      groomIsManglik: gManglik,
      brideIsManglik: bManglik,
      isNeutralized,
      summary: mangalSummary,
    },
  };
}

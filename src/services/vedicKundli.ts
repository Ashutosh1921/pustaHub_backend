/**
 * High-Precision Vedic Astrology & Kundli Calculation Engine
 * Powered by Astronomical Ephemeris (VSOP87 / ELP2000) & Lahiri (Chitrapaksha) Ayanamsha
 */
import * as Astronomy from 'astronomy-engine';

export interface BirthDetails {
  fullName: string;
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM (24-hour)
  pob: string; // City / Town
  gender?: string;
  latitude?: number;
  longitude?: number;
  timezoneOffset?: number; // Hours from UTC (default +5.5 for IST)
}

export interface PlanetPosition {
  name: string;
  symbol: string;
  sanskritName: string;
  longitude: number; // 0 - 360
  rashiNumber: number; // 1 - 12 (1 = Mesha, 12 = Meena)
  rashiName: string;
  rashiLord: string;
  degreeInRashi: number; // 0 - 30
  degreeFormatted: string; // e.g. "18°"
  formattedWithSymbol: string; // e.g. "Ju¹⁸"
  nakshatra: string;
  pada: number; // 1 - 4
  house: number; // 1 - 12
  isRetrograde?: boolean;
}

export interface HouseData {
  houseNumber: number;
  rashiNumber: number;
  rashiName: string;
  rashiLord: string;
  planets: string[]; // e.g. ["Ju¹⁸", "Ra⁰⁷"]
  detailedPlanets?: Array<{
    name: string;
    symbol: string;
    degStr: string;
    formatted: string;
  }>;
}

export interface DoshaAnalysis {
  mangalDosha: {
    hasDosha: boolean;
    severity: 'None' | 'Anshik (Mild)' | 'Poorna (Strong)';
    description: string;
    remedy: string;
  };
  sadeSati: {
    isActive: boolean;
    phase: string;
    description: string;
    remedy: string;
  };
  kaalSarpDosha: {
    hasDosha: boolean;
    type: string;
    description: string;
    remedy: string;
  };
}

export interface KundliReportData {
  birthDetails: BirthDetails;
  ayanamsaDegree: number;
  lagnaRashiNumber: number;
  lagnaRashiName: string;
  lagnaDegree: number;
  lagnaNakshatra: string;
  moonRashiNumber: number;
  moonRashiName: string;
  janmaNakshatra: string;
  janmaNakshatraPada: number;
  sunSign: string;
  planets: PlanetPosition[];
  houses: Record<number, HouseData>;
  doshas: DoshaAnalysis;
  recommendations: {
    lifeGemstone: string;
    luckyGemstone: string;
    luckyColor: string;
    luckyDay: string;
    luckyNumber: number;
    beejMantra: string;
    ishtaDevata: string;
  };
}

// 12 Rashis (Zodiac Signs)
export const RASHIS = [
  { id: 1, name: 'Mesha (Aries)', lord: 'Mars', element: 'Fire' },
  { id: 2, name: 'Vrishabha (Taurus)', lord: 'Venus', element: 'Earth' },
  { id: 3, name: 'Mithuna (Gemini)', lord: 'Mercury', element: 'Air' },
  { id: 4, name: 'Karka (Cancer)', lord: 'Moon', element: 'Water' },
  { id: 5, name: 'Simha (Leo)', lord: 'Sun', element: 'Fire' },
  { id: 6, name: 'Kanya (Virgo)', lord: 'Mercury', element: 'Earth' },
  { id: 7, name: 'Tula (Libra)', lord: 'Venus', element: 'Air' },
  { id: 8, name: 'Vrischika (Scorpio)', lord: 'Mars', element: 'Water' },
  { id: 9, name: 'Dhanu (Sagittarius)', lord: 'Jupiter', element: 'Fire' },
  { id: 10, name: 'Makara (Capricorn)', lord: 'Saturn', element: 'Earth' },
  { id: 11, name: 'Kumbha (Aquarius)', lord: 'Saturn', element: 'Air' },
  { id: 12, name: 'Meena (Pisces)', lord: 'Jupiter', element: 'Water' },
];

// 27 Vedic Nakshatras (13°20' each)
export const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

// Comprehensive Indian City Coordinate Dictionary
const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  varanasi: { lat: 25.3176, lng: 82.9739 },
  kashi: { lat: 25.3176, lng: 82.9739 },
  azamgarh: { lat: 26.0687, lng: 83.1836 },
  gorakhpur: { lat: 26.7606, lng: 83.3732 },
  mau: { lat: 25.9419, lng: 83.5614 },
  jaunpur: { lat: 25.7464, lng: 82.6837 },
  ballia: { lat: 25.7580, lng: 84.1482 },
  ghazipur: { lat: 25.5866, lng: 83.5770 },
  mirzapur: { lat: 25.1337, lng: 82.5644 },
  allahabad: { lat: 25.4358, lng: 81.8463 },
  prayagraj: { lat: 25.4358, lng: 81.8463 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  ayodhya: { lat: 26.7922, lng: 82.1998 },
  faizabad: { lat: 26.7730, lng: 82.1460 },
  basti: { lat: 26.8000, lng: 82.7667 },
  deoria: { lat: 26.5024, lng: 83.7791 },
  sultanpur: { lat: 26.2648, lng: 82.0727 },
  delhi: { lat: 28.6139, lng: 77.2090 },
  'new delhi': { lat: 28.6139, lng: 77.2090 },
  noida: { lat: 28.5355, lng: 77.3910 },
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  gurgaon: { lat: 28.4595, lng: 77.0266 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  mumbai: { lat: 19.0760, lng: 72.8777 },
  pune: { lat: 18.5204, lng: 73.8567 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.3850, lng: 78.4867 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  patna: { lat: 25.5941, lng: 85.1376 },
  indore: { lat: 22.7196, lng: 75.8577 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  haridwar: { lat: 29.9457, lng: 78.1642 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  mathura: { lat: 27.4924, lng: 77.6737 },
  ujjain: { lat: 23.1765, lng: 75.7885 },
  surat: { lat: 21.1702, lng: 72.8311 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  ranchi: { lat: 23.3441, lng: 85.3096 },
  dehradun: { lat: 30.3165, lng: 78.0322 },
};

function toSuperscript(num: number): string {
  const map: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  };
  const str = String(num).padStart(2, '0');
  return str.split('').map(c => map[c] || c).join('');
}

/**
 * High-Precision Vedic Kundli Generator using VSOP87 planetary ephemeris
 */
export function generateVedicKundli(details: BirthDetails): KundliReportData {
  // 1. Resolve coordinates
  const cleanCity = (details.pob || 'Varanasi')
    .toLowerCase()
    .split(',')[0]
    .trim();

  const matchedCoords = CITY_COORDINATES[cleanCity] || { lat: 25.3176, lng: 82.9739 };
  const lat = details.latitude || matchedCoords.lat;
  const lng = details.longitude || matchedCoords.lng;
  const tzOffset = details.timezoneOffset !== undefined ? details.timezoneOffset : 5.5; // IST = UTC+5:30

  // 2. Parse Date & Time
  const [yearStr, monthStr, dayStr] = (details.dob || '2000-01-01').split('-');
  const [hourStr, minStr] = (details.tob || '12:00').split(':');

  const year = parseInt(yearStr, 10) || 2000;
  const month = parseInt(monthStr, 10) || 1;
  const day = parseInt(dayStr, 10) || 1;
  const localHour = parseInt(hourStr, 10) || 12;
  const localMin = parseInt(minStr, 10) || 0;

  // Convert IST to UTC
  let totalMin = localHour * 60 + localMin - Math.round(tzOffset * 60);
  let utcDay = day;
  if (totalMin < 0) {
    totalMin += 1440;
    utcDay -= 1;
  }
  const utcH = Math.floor(totalMin / 60);
  const utcM = totalMin % 60;

  const date = new Date(Date.UTC(year, month - 1, utcDay, utcH, utcM, 0));
  const time = new Astronomy.AstroTime(date);

  // 3. Lahiri (Chitrapaksha) Ayanamsha
  // Standard Indian astronomical constant: 23° 51' 25.53" at J2000 = 23.85709°
  // Precession rate = 50.29 arcseconds/year = 0.01396944 degrees/year
  const daysFromJ2000 = time.tt;
  const ayanamsha = 23.85709 + (daysFromJ2000 / 365.25) * 0.01396944;

  // 4. Calculate Celestial Positions
  const planetBodies = [
    { key: 'Sun', name: 'Surya (Sun)', english: 'Sun', symbol: 'Su' },
    { key: 'Moon', name: 'Chandra (Moon)', english: 'Moon', symbol: 'Mo' },
    { key: 'Mars', name: 'Mangal (Mars)', english: 'Mars', symbol: 'Ma' },
    { key: 'Mercury', name: 'Budha (Mercury)', english: 'Mercury', symbol: 'Me' },
    { key: 'Jupiter', name: 'Guru (Jupiter)', english: 'Jupiter', symbol: 'Ju' },
    { key: 'Venus', name: 'Shukra (Venus)', english: 'Venus', symbol: 'Ve' },
    { key: 'Saturn', name: 'Shani (Saturn)', english: 'Saturn', symbol: 'Sa' },
    { key: 'Uranus', name: 'Uranus', english: 'Uranus', symbol: 'Ur' },
    { key: 'Neptune', name: 'Neptune', english: 'Neptune', symbol: 'Ne' },
    { key: 'Pluto', name: 'Pluto', english: 'Pluto', symbol: 'Pl' },
  ];

  // 5. Calculate Ascendant (Lagna)
  const gmstHours = Astronomy.SiderealTime(time);
  const lstDeg = (gmstHours * 15 + lng + 360) % 360;
  const eps = 23.4392911; // True obliquity of ecliptic
  const ramcRad = (lstDeg * Math.PI) / 180;
  const epsRad = (eps * Math.PI) / 180;
  const latRad = (lat * Math.PI) / 180;

  // Exact Ascendant formula
  const yAsc = Math.cos(ramcRad);
  const xAsc = -Math.sin(ramcRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad);
  let ascTropical = (Math.atan2(yAsc, xAsc) * 180) / Math.PI;
  if (ascTropical < 0) ascTropical += 360;

  const lagnaSidereal = (ascTropical - ayanamsha + 360) % 360;
  const lagnaRashiNum = Math.floor(lagnaSidereal / 30) + 1;
  const lagnaDegInRashi = lagnaSidereal % 30;
  const lagnaRashiObj = RASHIS.find(r => r.id === lagnaRashiNum) || RASHIS[0];

  const lagnaNakshatraIdx = Math.floor(lagnaSidereal / (360 / 27));
  const lagnaNakshatra = NAKSHATRAS[lagnaNakshatraIdx % 27];

  // 6. Calculate all planets with Nakshatras, Rashis, and Bhavas
  const planets: PlanetPosition[] = [];
  const housePlanets: Record<number, string[]> = {
    1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    7: [], 8: [], 9: [], 10: [], 11: [], 12: []
  };
  const houseDetailedPlanets: Record<number, Array<{ name: string; symbol: string; degStr: string; formatted: string }>> = {
    1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    7: [], 8: [], 9: [], 10: [], 11: [], 12: []
  };

  for (const b of planetBodies) {
    let elon = 0;
    if (b.key === 'Sun') {
      elon = Astronomy.SunPosition(time).elon;
    } else {
      const geo = Astronomy.GeoVector(Astronomy.Body[b.key as keyof typeof Astronomy.Body], time, false);
      elon = Astronomy.Ecliptic(geo).elon;
    }

    const sidereal = (elon - ayanamsha + 360) % 360;
    const rashiNum = Math.floor(sidereal / 30) + 1;
    const rashiObj = RASHIS.find(r => r.id === rashiNum) || RASHIS[0];
    const degInRashi = sidereal % 30;
    const degFloor = Math.floor(degInRashi);

    const nakshatraIndex = Math.floor(sidereal / (360 / 27));
    const nakshatraName = NAKSHATRAS[nakshatraIndex % 27];
    const pada = Math.floor((sidereal % (360 / 27)) / (360 / 108)) + 1;

    let houseNum = rashiNum - lagnaRashiNum + 1;
    if (houseNum <= 0) houseNum += 12;

    const formattedSup = `${b.symbol}${toSuperscript(degFloor)}`;
    housePlanets[houseNum].push(formattedSup);
    houseDetailedPlanets[houseNum].push({
      name: b.english,
      symbol: b.symbol,
      degStr: String(degFloor).padStart(2, '0'),
      formatted: formattedSup,
    });

    planets.push({
      name: b.english,
      symbol: b.symbol,
      sanskritName: b.name,
      longitude: sidereal,
      rashiNumber: rashiNum,
      rashiName: rashiObj.name,
      rashiLord: rashiObj.lord,
      degreeInRashi: degInRashi,
      degreeFormatted: `${degInRashi.toFixed(1)}°`,
      formattedWithSymbol: formattedSup,
      nakshatra: nakshatraName,
      pada,
      house: houseNum,
    });
  }

  // 7. Lunar Nodes (Rahu & Ketu)
  const T = time.tt / 36525.0;
  let nodeMean = (125.04452 - 1934.136261 * T + 0.0020708 * T * T) % 360;
  if (nodeMean < 0) nodeMean += 360;

  const rahuSidereal = (nodeMean - ayanamsha + 360) % 360;
  const ketuSidereal = (rahuSidereal + 180) % 360;

  const nodes = [
    { key: 'Rahu', name: 'Rahu (North Node)', english: 'Rahu', symbol: 'Ra', sidereal: rahuSidereal },
    { key: 'Ketu', name: 'Ketu (South Node)', english: 'Ketu', symbol: 'Ke', sidereal: ketuSidereal },
  ];

  for (const n of nodes) {
    const rashiNum = Math.floor(n.sidereal / 30) + 1;
    const rashiObj = RASHIS.find(r => r.id === rashiNum) || RASHIS[0];
    const degInRashi = n.sidereal % 30;
    const degFloor = Math.floor(degInRashi);

    const nakshatraIndex = Math.floor(n.sidereal / (360 / 27));
    const nakshatraName = NAKSHATRAS[nakshatraIndex % 27];
    const pada = Math.floor((n.sidereal % (360 / 27)) / (360 / 108)) + 1;

    let houseNum = rashiNum - lagnaRashiNum + 1;
    if (houseNum <= 0) houseNum += 12;

    const formattedSup = `${n.symbol}${toSuperscript(degFloor)}`;
    housePlanets[houseNum].push(formattedSup);
    houseDetailedPlanets[houseNum].push({
      name: n.english,
      symbol: n.symbol,
      degStr: String(degFloor).padStart(2, '0'),
      formatted: formattedSup,
    });

    planets.push({
      name: n.english,
      symbol: n.symbol,
      sanskritName: n.name,
      longitude: n.sidereal,
      rashiNumber: rashiNum,
      rashiName: rashiObj.name,
      rashiLord: rashiObj.lord,
      degreeInRashi: degInRashi,
      degreeFormatted: `${degInRashi.toFixed(1)}°`,
      formattedWithSymbol: formattedSup,
      nakshatra: nakshatraName,
      pada,
      house: houseNum,
    });
  }

  // 8. Build 12 Houses
  const houses: Record<number, HouseData> = {};
  for (let h = 1; h <= 12; h++) {
    let rNum = lagnaRashiNum + h - 1;
    if (rNum > 12) rNum -= 12;
    const rObj = RASHIS.find(r => r.id === rNum) || RASHIS[0];
    houses[h] = {
      houseNumber: h,
      rashiNumber: rNum,
      rashiName: rObj.name,
      rashiLord: rObj.lord,
      planets: housePlanets[h] || [],
      detailedPlanets: houseDetailedPlanets[h] || [],
    };
  }

  // 9. Moon details
  const moonPlanet = planets.find(p => p.name === 'Moon') || planets[1];
  const moonRashiNum = moonPlanet.rashiNumber;
  const moonRashiName = moonPlanet.rashiName;
  const janmaNakshatra = moonPlanet.nakshatra;
  const janmaNakshatraPada = moonPlanet.pada;

  const sunPlanet = planets.find(p => p.name === 'Sun') || planets[0];

  // 10. Dosha Analysis
  // Mangal Dosha: Mars in houses 1, 4, 7, 8, 12 from Lagna or Moon
  const marsPlanet = planets.find(p => p.name === 'Mars');
  const marsHouseFromLagna = marsPlanet?.house || 1;
  const marsHouseFromMoon =
    ((marsPlanet ? marsPlanet.rashiNumber - moonRashiNum + 1 : 1) + 12) % 12 || 12;

  const mangalHouses = [1, 4, 7, 8, 12];
  const isManglikLagna = mangalHouses.includes(marsHouseFromLagna);
  const isManglikMoon = mangalHouses.includes(marsHouseFromMoon);
  const hasMangalDosha = isManglikLagna || isManglikMoon;

  const mangalSeverity: 'None' | 'Anshik (Mild)' | 'Poorna (Strong)' = !hasMangalDosha
    ? 'None'
    : marsHouseFromLagna === 7 || marsHouseFromLagna === 8
    ? 'Poorna (Strong)'
    : 'Anshik (Mild)';

  const mangalDescription = !hasMangalDosha
    ? `Mars is placed harmoniously in house ${marsHouseFromLagna}. No Kuja/Mangal Dosha is observed in this birth chart.`
    : `Mars sits in house ${marsHouseFromLagna} causing ${mangalSeverity} Mangal Dosha. This influences passion, determination, and requires mindful communication in partnerships.`;

  const mangalRemedy = !hasMangalDosha
    ? 'No remedy required. Maintain Tuesday discipline and Gayatri chanting.'
    : 'Chant Hanuman Chalisa daily, offer water to the rising Sun, and observe fasting or sattvic discipline on Tuesdays. Wearing Red Coral (Moonga) after astrologer consultation is beneficial.';

  // Shani Sade Sati: Saturn currently transiting Pisces (Meena - Rashi 12)
  const currentSaturnRashi = 12;
  const diffFromMoon = currentSaturnRashi - moonRashiNum;
  let sadeSatiActive = false;
  let sadeSatiPhase = 'Not Active';
  let sadeSatiDesc =
    'Saturn is currently in harmony with your Natal Moon. You are free from Shani Sade Sati influence at this time.';

  if (diffFromMoon === -1 || diffFromMoon === 11) {
    sadeSatiActive = true;
    sadeSatiPhase = 'First Phase (Rising / 1st Dhaiya)';
    sadeSatiDesc =
      'Saturn transits the 12th house from your Natal Moon. Calls for financial vigilance, foreign travel, and spiritual introspection.';
  } else if (diffFromMoon === 0) {
    sadeSatiActive = true;
    sadeSatiPhase = 'Peak Phase (Core / 2nd Dhaiya)';
    sadeSatiDesc =
      'Saturn transits over your Natal Moon. Promotes profound life restructuring, maturity, self-discipline, and enduring karmic growth.';
  } else if (diffFromMoon === 1 || diffFromMoon === -11) {
    sadeSatiActive = true;
    sadeSatiPhase = 'Setting Phase (Resolution / 3rd Dhaiya)';
    sadeSatiDesc =
      'Saturn transits the 2nd house from your Natal Moon. Financial consolidation and stability return as long-standing challenges dissolve.';
  }

  const sadeSatiRemedy = sadeSatiActive
    ? 'Light a mustard oil lamp under a Peepal tree on Saturday evenings. Chant Shani Beej Mantra: "Om Sham Shanaishcharaye Namah" 108 times and serve the underprivileged.'
    : 'Recite Hanuman Chalisa on Saturdays for perpetual Saturn grace and mental tranquility.';

  // Kaal Sarp Dosha
  const rahuPlanet = planets.find(p => p.name === 'Rahu');
  const ketuPlanet = planets.find(p => p.name === 'Ketu');
  const rLong = rahuPlanet?.longitude || 0;
  const kLong = ketuPlanet?.longitude || 180;

  const corePlanets = planets.filter(p => !['Rahu', 'Ketu', 'Uranus', 'Neptune', 'Pluto'].includes(p.name));
  const arc1 = corePlanets.every(p => ((p.longitude - rLong + 360) % 360) < 180);
  const arc2 = corePlanets.every(p => ((p.longitude - kLong + 360) % 360) < 180);
  const hasKaalSarp = arc1 || arc2;

  const kaalSarpTypes = [
    'Anant Kaal Sarp', 'Kulik Kaal Sarp', 'Vasuki Kaal Sarp', 'Shankhpal Kaal Sarp',
    'Padma Kaal Sarp', 'Mahapadma Kaal Sarp', 'Takshak Kaal Sarp', 'Karkotak Kaal Sarp',
  ];
  const kaalSarpType = hasKaalSarp
    ? kaalSarpTypes[(lagnaRashiNum - 1) % kaalSarpTypes.length]
    : 'None';

  const kaalSarpDesc = hasKaalSarp
    ? `All physical planets reside on one hemisphere between Rahu and Ketu (${kaalSarpType} Yoga). Often marks intense determination and monumental life achievements following initial struggle.`
    : 'Planets are freely distributed across both hemispheres of your chart. No Kaal Sarp Dosha present.';

  const kaalSarpRemedy = hasKaalSarp
    ? 'Perform Jalabhisheka with milk and bilva leaves on Lord Shiva on Mondays or Nag Panchami. Chant the Maha Mrityunjaya Mantra daily.'
    : 'Worship Lord Shiva daily with incense and clean mind to sustain divine cosmic protection.';

  // 11. Recommendations
  const gemstoneMap: Record<
    number,
    { life: string; lucky: string; color: string; day: string; mantra: string; deity: string }
  > = {
    1: { life: 'Red Coral (Moonga)', lucky: 'Yellow Sapphire (Pukhraj)', color: 'Crimson & Saffron', day: 'Tuesday', mantra: 'Om Kram Kreem Kroum Sah Bhaumaye Namah', deity: 'Lord Kartikeya & Hanuman' },
    2: { life: 'Diamond / White Zircon', lucky: 'Blue Sapphire (Neelam)', color: 'White & Cream', day: 'Friday', mantra: 'Om Shum Shukraye Namah', deity: 'Maa Lakshmi' },
    3: { life: 'Emerald (Panna)', lucky: 'Blue Sapphire', color: 'Green & Emerald', day: 'Wednesday', mantra: 'Om Bum Budhaye Namah', deity: 'Lord Ganesha & Vishnu' },
    4: { life: 'Natural Pearl (Moti)', lucky: 'Red Coral', color: 'Milky White & Silver', day: 'Monday', mantra: 'Om Som Somaye Namah', deity: 'Lord Shiva' },
    5: { life: 'Ruby (Manikya)', lucky: 'Yellow Sapphire', color: 'Golden Yellow & Ruby Red', day: 'Sunday', mantra: 'Om Hram Hreem Hroum Sah Suryaye Namah', deity: 'Surya Narayana' },
    6: { life: 'Emerald (Panna)', lucky: 'Diamond / Opal', color: 'Forest Green', day: 'Wednesday', mantra: 'Om Budhaye Namah', deity: 'Lord Vishnu' },
    7: { life: 'Diamond / Opal', lucky: 'Blue Sapphire', color: 'Royal Blue & Ivory', day: 'Friday', mantra: 'Om Shukraye Namah', deity: 'Maa Mahalakshmi' },
    8: { life: 'Red Coral (Moonga)', lucky: 'Yellow Sapphire', color: 'Deep Scarlet & Orange', day: 'Tuesday', mantra: 'Om Angarkaye Namah', deity: 'Lord Hanuman' },
    9: { life: 'Yellow Sapphire (Pukhraj)', lucky: 'Ruby', color: 'Vibrant Yellow & Gold', day: 'Thursday', mantra: 'Om Gram Greem Groum Sah Gurave Namah', deity: 'Lord Dakshinamurthy' },
    10: { life: 'Blue Sapphire (Neelam)', lucky: 'Emerald', color: 'Deep Navy & Black', day: 'Saturday', mantra: 'Om Sham Shanaishcharaye Namah', deity: 'Lord Bhairava & Shani' },
    11: { life: 'Blue Sapphire (Neelam)', lucky: 'Diamond', color: 'Sky Blue & Purple', day: 'Saturday', mantra: 'Om Shanaishcharaye Namah', deity: 'Lord Shiva' },
    12: { life: 'Yellow Sapphire (Pukhraj)', lucky: 'Red Coral', color: 'Saffron & Gold', day: 'Thursday', mantra: 'Om Gurave Namah', deity: 'Lord Brihaspati & Narayana' },
  };

  const rec = gemstoneMap[lagnaRashiNum] || gemstoneMap[1];

  return {
    birthDetails: {
      ...details,
      latitude: lat,
      longitude: lng,
    },
    ayanamsaDegree: Number(ayanamsha.toFixed(4)),
    lagnaRashiNumber: lagnaRashiNum,
    lagnaRashiName: lagnaRashiObj.name,
    lagnaDegree: Number(lagnaDegInRashi.toFixed(2)),
    lagnaNakshatra,
    moonRashiNumber: moonRashiNum,
    moonRashiName,
    janmaNakshatra,
    janmaNakshatraPada,
    sunSign: sunPlanet.rashiName,
    planets,
    houses,
    doshas: {
      mangalDosha: {
        hasDosha: hasMangalDosha,
        severity: mangalSeverity,
        description: mangalDescription,
        remedy: mangalRemedy,
      },
      sadeSati: {
        isActive: sadeSatiActive,
        phase: sadeSatiPhase,
        description: sadeSatiDesc,
        remedy: sadeSatiRemedy,
      },
      kaalSarpDosha: {
        hasDosha: hasKaalSarp,
        type: kaalSarpType,
        description: kaalSarpDesc,
        remedy: kaalSarpRemedy,
      },
    },
    recommendations: {
      lifeGemstone: rec.life,
      luckyGemstone: rec.lucky,
      luckyColor: rec.color,
      luckyDay: rec.day,
      luckyNumber: (lagnaRashiNum % 9) + 1,
      beejMantra: rec.mantra,
      ishtaDevata: rec.deity,
    },
  };
}

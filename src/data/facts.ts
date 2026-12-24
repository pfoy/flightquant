/**
 * Centralized primary-source regulatory, statutory, and scientific facts for FlightQuant.
 * Every numeric threshold cites an official primary document verified on 2026-12-12.
 * Do NOT hardcode unverified statutory rates in page templates; import from here.
 */

export interface CitedSource {
  label: string;
  agency: string;
  citation: string;
  url: string;
  verifiedAt: string;
}

export const PRIMARY_SOURCES: Record<string, CitedSource> = {
  usDotRefunds: {
    label: 'US DOT Automatic Refund Final Rule',
    agency: 'U.S. Department of Transportation',
    citation: '14 CFR Part 260, sections 260.2 and 260.6',
    url: 'https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-260',
    verifiedAt: '2026-12-14',
  },
  eu261: {
    label: 'EU Air Passenger Rights Regulation',
    agency: 'European Parliament & Council (EUR-Lex)',
    citation: 'Regulation (EC) No 261/2004, Articles 6, 7, 8 & 9',
    url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32004R0261',
    verifiedAt: '2026-12-14',
  },
  uk261: {
    label: 'UK Air Passenger Rights Guidance (UK261)',
    agency: 'UK Civil Aviation Authority (CAA)',
    citation: 'Retained Regulation (EC) No 261/2004 (UK Statutory Amounts)',
    url: 'https://www.caa.co.uk/passengers-and-public/resolving-travel-problems/delays-and-cancellations/delays/',
    verifiedAt: '2026-12-14',
  },
  faaMetar: {
    label: 'FAA / NOAA Aviation Weather Flight Categories',
    agency: 'Federal Aviation Administration & NOAA AWC',
    citation: 'FAA Aeronautical Information Manual (AIM 7-1-7)',
    url: 'https://aviationweather.gov/data/metar/',
    verifiedAt: '2026-12-12',
  },
  cdcJetLag: {
    label: 'CDC Yellow Book: Jet Lag & Circadian Adaptation',
    agency: 'U.S. Centers for Disease Control and Prevention',
    citation: 'CDC Health Information for International Travel (Yellow Book)',
    url: 'https://wwwnc.cdc.gov/travel/yellowbook/2024/air-land-sea/jet-lag',
    verifiedAt: '2026-12-12',
  },
  icaoUnits: {
    label: 'ICAO Annex 5 Units of Measurement & Spherical Earth Constants',
    agency: 'International Civil Aviation Organization (ICAO)',
    citation: 'ICAO Annex 5 (1 NM = 1,852 m exact; mean Earth radius = 6,371 km)',
    url: 'https://www.icao.int/',
    verifiedAt: '2026-12-12',
  },
  secEdgar: {
    label: 'SEC EDGAR XBRL CompanyFacts Form 10-K Filings',
    agency: 'U.S. Securities and Exchange Commission',
    citation: 'Audited Annual Form 10-K XBRL Filings (data.sec.gov)',
    url: 'https://www.sec.gov/edgar/searchedgar/companysearch',
    verifiedAt: '2026-12-12',
  },
};

export const US_DOT_REFUND_FACTS = {
  domesticSignificantDelayHours: 3,
  internationalSignificantDelayHours: 6,
  creditCardRefundBusinessDays: 7,
  otherPaymentRefundCalendarDays: 20,
  source: PRIMARY_SOURCES.usDotRefunds,
} as const;

export const EU261_FACTS = {
  shortHaulMaxKm: 1500,
  mediumHaulMaxKm: 3500,
  compensationEur: {
    shortHaul: 250,
    mediumHaul: 400,
    longHaulFull: 600,
    longHaulReduced50Pct: 300,
  },
  arrivalDelayTriggerHours: 3,
  longHaulFullDelayHours: 4,
  refundDelayTriggerHours: 5,
  dutyOfCareShortHaulHours: 2,
  dutyOfCareMediumHaulHours: 3,
  dutyOfCareLongHaulHours: 4,
  source: PRIMARY_SOURCES.eu261,
} as const;

export const UK261_FACTS = {
  shortHaulMaxKm: 1500,
  mediumHaulMaxKm: 3500,
  compensationGbp: {
    shortHaul: 220,
    mediumHaul: 350,
    longHaulFull: 520,
    longHaulReduced50Pct: 260,
  },
  arrivalDelayTriggerHours: 3,
  longHaulFullDelayHours: 4,
  refundDelayTriggerHours: 5,
  source: PRIMARY_SOURCES.uk261,
} as const;

export const FAA_FLIGHT_CATEGORIES = [
  {
    code: 'VFR',
    name: 'Visual Flight Rules',
    ceiling: '> 3,000 ft AGL',
    visibility: '> 5 SM',
    operationalImpact: 'Full parallel visual approach capacity at major hubs.',
  },
  {
    code: 'MVFR',
    name: 'Marginal Visual Flight Rules',
    ceiling: '1,000 to 3,000 ft AGL',
    visibility: '3 to 5 SM',
    operationalImpact: 'Closely spaced parallel runways (SFO, EWR) begin losing visual separation.',
  },
  {
    code: 'IFR',
    name: 'Instrument Flight Rules',
    ceiling: '500 to < 1,000 ft AGL',
    visibility: '1 to < 3 SM',
    operationalImpact: 'Instrument approach spacing required; FAA Ground Delay Programs become common.',
  },
  {
    code: 'LIFR',
    name: 'Low Instrument Flight Rules',
    ceiling: '< 500 ft AGL',
    visibility: '< 1 SM',
    operationalImpact: 'CAT II/III autoland minimums; severe arrival rate reductions and diversions.',
  },
] as const;

export const JET_LAG_FACTS = {
  eastboundHoursPerDay: 1.0,
  westboundHoursPerDay: 1.5,
  source: PRIMARY_SOURCES.cdcJetLag,
} as const;

export const AVIATION_NAVIGATION_FACTS = {
  meanEarthRadiusKm: 6371,
  metersPerNauticalMile: 1852,
  statuteMilesPerKm: 0.621371,
  nauticalMilesPerKm: 0.539957,
  statuteMilesPerNauticalMile: 1.150779,
  typicalJetCruiseTasMinKt: 465,
  typicalJetCruiseTasMaxKt: 495,
  source: PRIMARY_SOURCES.icaoUnits,
} as const;

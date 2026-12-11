export const SITE_NAME = 'FlightQuant';
export const SITE_URL = 'https://flightquant.com';
export const SITE_TAGLINE = 'Quantitative Aviation, Live FAA Delays, TSA Throughput & Airline Economics';
export const SITE_DESCRIPTION =
  'Live FAA airport delays, NOAA Aviation Weather METARs across 15 US hubs, official TSA checkpoint passenger counts, SEC 10-K airline financials, and aviation calculators.';
export const INDEXNOW_KEY = 'flq73a89c4e1b2d5f06a94e7c2b18d3e';
export const EDITORIAL_EMAIL = 'editorial@flightquant.com';

export const NAV_LINKS = [
  { label: 'Airports', href: '/airports/' },
  { label: 'Airlines', href: '/airlines/' },
  { label: 'TSA Volume', href: '/tsa/' },
  { label: 'Calculators', href: '/calculators/' },
  { label: 'News', href: '/news/' },
  { label: 'Guides', href: '/guides/' },
];

export const CALCULATORS = [
  {
    slug: 'flight-time-distance',
    title: 'Flight Time, Great-Circle Distance & Jet Stream Calculator',
    shortTitle: 'Flight Time & Distance',
    category: 'Flight Ops',
    description:
      'Compute exact Great-Circle mileage between major hub airports, airborne vs. block time, and headwind or tailwind schedule impact.',
  },
  {
    slug: 'flight-delay-compensation',
    title: 'EU261 & US DOT Flight Delay Compensation Calculator',
    shortTitle: 'Delay Compensation',
    category: 'Passenger Rights',
    description:
      'Check statutory EUR 250, EUR 400, or EUR 600 EU261 cash compensation and US DOT automatic refund eligibility by route, distance, and delay cause.',
  },
  {
    slug: 'points-cpm',
    title: 'Frequent Flyer Miles & Points Valuation Calculator',
    shortTitle: 'Points Value (CPP)',
    category: 'Loyalty Economics',
    description:
      'Calculate exact Cents Per Point (CPP) redemption value after taxes and carrier surcharges to decide whether to book cash or burn miles.',
  },
  {
    slug: 'airline-unit-economics',
    title: 'Airline Unit Economics (RASM, CASM & Breakeven) Calculator',
    shortTitle: 'RASM / CASM Unit Model',
    category: 'Airline Finance',
    description:
      'Model Available Seat Miles (ASM), Revenue per ASM (RASM), Cost per ASM (CASM), breakeven load factor, and flight-level profit margins.',
  },
  {
    slug: 'jet-lag-recovery',
    title: 'Jet Lag Recovery & Circadian Shift Calculator',
    shortTitle: 'Jet Lag Recovery',
    category: 'Long-Haul Travel',
    description:
      'Estimate circadian adaptation days for eastbound vs. westbound flights and generate an optimal light-exposure adjustment window.',
  },
];

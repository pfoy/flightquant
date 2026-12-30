import type { APIRoute } from 'astro';
import { CALCULATORS } from '../config';
import { getAllNews, getAllGuides } from '../lib/content';
import { getAllAirports } from '../lib/airports';
import { getAllCompanyProfiles, getLiveCompanyFinancials } from '../lib/companies';

export const GET: APIRoute = () => {
  const items = [
    { type: 'Tracker', title: 'FAA Airport Delays & Top 100 U.S. Hub METARs', url: '/airports/', excerpt: 'FAA NAS ground stops, delays, and NOAA Aviation Weather Center METARs across the Top 100 busiest U.S. commercial airports.' },
    { type: 'Directory', title: 'U.S. Global Entry Enrollment Centers & Enrollment on Arrival (99 Locations)', url: '/global-entry-centers/', excerpt: 'Official U.S. CBP directory of 99 Global Entry Enrollment Centers across 47 states plus 66 walk-up Enrollment on Arrival (EoA) airports.' },
    { type: 'Tracker', title: 'Airlines, Cruises & Travel SEC 10-K Financials', url: '/airlines/', excerpt: 'Audited annual revenue, net income, margins, and operating cash flow across 12 public travel giants.' },
    { type: 'Directory', title: 'Airline Baggage Fees, Carry-On Dimensions & Seat Pitch (62 Airlines)', url: '/baggage-fees/', excerpt: 'Compare checked bag fees, 40 lb vs. 50 lb weight limits, carry-on dimensions (in & cm), economy seat pitch, Wi-Fi pricing, and credit card waivers across 62 airlines.' },
    { type: 'Database', title: 'U.S. Aviation Pay Scales: Pilots, FAA ATC & Flight Attendants', url: '/aviation-salaries/', excerpt: 'Compare official May 2025 BLS OEWS aviation median wages, FAA ATC Level 4-12 facility pay bands, and published union pilot and flight attendant pay scales across 12 U.S. airlines.' },
    { type: 'Database', title: 'Top 100 Busiest U.S. Domestic Routes & Top 50 Longest Nonstop Flights', url: '/routes/', excerpt: 'DOT BTS T-100 busiest U.S. air corridors with annual passengers and average fares plus the 50 longest nonstop commercial flights in the world.' },
    { type: 'Tracker', title: 'Quarterly airline results and cost per seat mile', url: '/airline-quarters/', excerpt: 'SEC filings, RASM, CASM and operating margin for AAL, DAL, UAL and LUV.' },
    { type: 'Directory', title: 'US airport codes by city and state', url: '/airport-codes/', excerpt: 'Search FAA and ICAO identifiers, airport names and cities. Download the airport directory as CSV.' },
    { type: 'Tracker', title: 'TSA screening trends, December 7–13, 2026', url: '/weekly/', excerpt: 'Compare TSA checkpoint counts with prior weeks and matched weekdays.' },
    { type: 'Tracker', title: 'Airbus and Boeing aircraft orders and deliveries', url: '/aircraft/', excerpt: 'Airbus monthly activity and Boeing quarterly net orders, program deliveries and backlog.' },
    { type: 'Tool', title: 'Live METAR & TAF Plain-English Decoder', url: '/metar-decoder/', excerpt: 'Instant plain-English METAR and TAF aviation weather decoder for 100 U.S. hub airports and any custom ICAO observation string.' },
    { type: 'Directory', title: 'FAA N-Number Tail Lookup (29,605 Commercial & Turbine Aircraft)', url: '/tail-lookup/', excerpt: 'Search 29,605 active U.S. commercial airliners and heavy turbine aircraft from the official FAA Aircraft Registration Master Database.' },
    { type: 'Tracker', title: 'U.S. Aviation Safety: NTSB Investigations & FAA Airworthiness Directives', url: '/safety/', excerpt: 'Track 100 recent U.S. NTSB aviation accident and incident investigations (CAROL) and 79 FAA Airworthiness Directives (Federal Register).' },
    { type: 'Tracker', title: 'TSA Daily Checkpoint Passenger Volumes', url: '/tsa/', excerpt: 'Official daily US TSA airport screening counts, 7-day average, and 2026 peak travel days.' },
    { type: 'Tracker', title: 'Airline On-Time Performance Rankings', url: '/on-time/', excerpt: 'Monthly BTS on-time, cancellation and delay-cause rankings for US airlines and the 30 busiest airports.' },
    ...getAllAirports().map((a) => ({
      type: 'Airport',
      title: `${a.iata} (${a.shortName}) Delays, METAR & Operations`,
      url: `/airports/${a.slug}/`,
      excerpt: `${a.fullName} (${a.icao}) dated FAA NAS status, NOAA METARs, ${a.runwayCount} runways, ${a.gateCount} gates, and ${a.delayRiskTier.toLowerCase()} delay-risk guide.`,
    })),
    ...getAllCompanyProfiles().map((c) => {
      const fin = getLiveCompanyFinancials(c.ticker);
      return {
        type: 'Company',
        title: `${c.name} (${c.ticker}) SEC 10-K Financials`,
        url: `/airlines/${c.slug}/`,
        excerpt: fin
          ? `${c.name} (${c.exchange}: ${c.ticker}) audited 10-K revenue $${fin.revenueB.toFixed(2)}B, net margin ${fin.netMarginPct !== null ? `${fin.netMarginPct.toFixed(1)}%` : 'N/A'}, and operating cash flow $${fin.operatingCashFlowB.toFixed(2)}B.`
          : c.businessModel,
      };
    }),
    ...CALCULATORS.map((c) => ({
      type: 'Calculator',
      title: c.title,
      url: `/calculators/${c.slug}/`,
      excerpt: c.description,
    })),
    ...getAllNews().map((n) => ({
      type: 'News',
      title: n.title,
      url: `/news/${n.slug}/`,
      excerpt: n.excerpt,
    })),
    ...getAllGuides().map((g) => ({
      type: 'Guide',
      title: g.title,
      url: `/guides/${g.slug}/`,
      excerpt: g.excerpt,
    })),
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

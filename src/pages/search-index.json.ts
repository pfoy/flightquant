import type { APIRoute } from 'astro';
import { CALCULATORS } from '../config';
import { getAllNews, getAllGuides } from '../lib/content';
import { getAllAirports } from '../lib/airports';
import { getAllCompanyProfiles, getLiveCompanyFinancials } from '../lib/companies';

export const GET: APIRoute = () => {
  const items = [
    { type: 'Tracker', title: 'Live FAA Airport Delays & 15-Hub METARs', url: '/airports/', excerpt: 'Real-time FAA NAS ground stops, delays, and NOAA Aviation Weather Center hub METARs.' },
    { type: 'Tracker', title: 'Airlines, Cruises & Travel SEC 10-K Financials', url: '/airlines/', excerpt: 'Audited annual revenue, net income, margins, and operating cash flow across 12 public travel giants.' },
    { type: 'Tracker', title: 'TSA Daily Checkpoint Passenger Volumes', url: '/tsa/', excerpt: 'Official daily US TSA airport screening counts, 7-day average, and 2026 peak travel days.' },
    { type: 'Tracker', title: 'Airline On-Time Performance Rankings', url: '/on-time/', excerpt: 'Monthly BTS on-time, cancellation and delay-cause rankings for US airlines and the 30 busiest airports.' },
    ...getAllAirports().map((a) => ({
      type: 'Airport',
      title: `${a.iata} (${a.shortName}) Delays, METAR & Operations`,
      url: `/airports/${a.slug}/`,
      excerpt: `${a.fullName} (${a.icao}) live FAA NAS status, NOAA METARs, ${a.runwayCount} runways, ${a.gateCount} gates, and ${a.delayRiskTier.toLowerCase()} delay-risk guide.`,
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

import type { APIRoute } from 'astro';
import { SITE_URL, CALCULATORS } from '../config';
import { getAllNews, getAllGuides } from '../lib/content';
import { getAllAirports } from '../lib/airports';
import { getAllCompanyProfiles } from '../lib/companies';

export const GET: APIRoute = () => {
  const today = new Date().toISOString().slice(0, 10);
  const staticUrls = [
    '/',
    '/airports/',
    '/global-entry-centers/',
    '/airlines/',
    '/baggage-fees/',
    '/aviation-salaries/',
    '/routes/',
    '/airline-quarters/',
    '/airport-codes/',
    '/weekly/',
    '/aircraft/',
    '/metar-decoder/',
    '/tail-lookup/',
    '/safety/',
    '/tsa/',
    '/on-time/',
    '/calculators/',
    '/news/',
    '/guides/',
    '/about/',
    '/methodology/',
    '/editorial-policy/',
    '/contact/',
    '/privacy/',
    '/terms/',
    '/search/',
  ];

  const entries = [
    ...staticUrls.map((p) => ({ path: p, lastmod: today })),
    ...getAllAirports().map((a) => ({ path: `/airports/${a.slug}/`, lastmod: today })),
    ...getAllCompanyProfiles().map((c) => ({ path: `/airlines/${c.slug}/`, lastmod: today })),
    ...CALCULATORS.map((c) => ({ path: `/calculators/${c.slug}/`, lastmod: today })),
    ...getAllNews().map((n) => ({ path: `/news/${n.slug}/`, lastmod: n.publishedAt.slice(0, 10) })),
    ...getAllGuides().map((g) => ({ path: `/guides/${g.slug}/`, lastmod: g.updatedAt.slice(0, 10) })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((e) => `  <url><loc>${SITE_URL}${e.path}</loc><lastmod>${e.lastmod}</lastmod></url>`)
  .join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

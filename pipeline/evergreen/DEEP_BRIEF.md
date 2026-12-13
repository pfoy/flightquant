# Evergreen rewrite brief (for writer agents)

You turn one thin FlightQuant page into a page a reader would bookmark: the best plain-English, sourced
explanation of this company/airport/topic for a US traveler or investor, with real numbers and a worked
example. Repo: /Users/peterfoy/code/flightquant.

## What you write
One file per slug: `src/data/<section>-deep/<slug>.json` (airlines: `src/data/airline-deep/<slug>.json`).
Write nothing else. Do not edit `src/lib/companies.ts`, page templates or other agents' files.

```json
{
  "slug": "aal",
  "updated": "YYYY-MM-DD (today)",
  "title": "American Airlines (AAL) Financials: 2025 10-K Explained",
  "metaDescription": "110-165 chars: what the reader gets",
  "sections": [
    { "h": "Plain or question-style heading", "paras": ["...", "..."],
      "table": { "caption": "...", "headers": ["..."], "rows": [["..."]] } }
  ],
  "faqs": [ { "q": "Real question people search", "a": "2-4 sentences, answer first" } ],
  "sources": [ { "title": "American Airlines Group Form 10-K for 2025", "url": "https://www.sec.gov/...", "publisher": "SEC EDGAR" } ]
}
```
- `table` optional per section (max 5 columns, no sentences in cells). `paras` may contain `<a href="/...">`
  links to real FlightQuant pages (check `dist/<path>/index.html` exists) and `<strong>`. No other HTML.
- `title` max 65 characters. No "Ultimate", "Complete Guide", no year stuffing.

## What good looks like (700-1,200 words in 4-7 sections)
1. What it is, in two plain sentences.
2. How it actually works, with the current figures. Airlines: where the money comes from (passenger,
   loyalty/co-brand card, cargo), cost structure (fuel, labor), fleet and hubs, from the latest 10-K.
3. At least one worked example with real numbers, shown step by step (e.g. net margin from the 10-K
   income statement; unit revenue math; what a 10-cent jet fuel move does to annual cost using the 10-K's
   gallons consumed). Do the arithmetic yourself and check it.
4. Who it matters for / what changed this year (dated).
5. Common misconceptions.
6. What to do / where to look next: link our calculators, `/airports/<code>/`, `/tsa/`, related news.
- Every paragraph must be specific to THIS page. If a sentence would fit on another company's page with the
  name swapped, cut it.
- 4-6 FAQs that differ from the headings, answered in the first sentence.
- 2-5 sources, primary first: SEC EDGAR filings (10-K, 10-Q, 8-K), FAA, DOT/BTS, TSA, airline investor
  relations pages. Only cite a URL you opened and that says what you claim.

## Facts
- Figures must match `src/data/companies.json` (synced from SEC XBRL) where they overlap; passenger-rights
  figures must match `src/data/facts.ts`. Say which fiscal year a figure is for. If you cannot verify a
  number, leave it out. Never write a figure from memory.
- No investment advice ("buy", "undervalued"). Explain, don't recommend.
- Plain American English, short sentences, zero em dashes, no hype (massive, skyrocket, plummet, landscape,
  delve, unlock, game-changer).

## Before you finish
`npm run build` (once, if dist/ is missing), then `python3 pipeline/evergreen/check_deep.py <section> <slug>`.
Fix everything it reports. Report back: slug, word count, sources, anything you could not verify.

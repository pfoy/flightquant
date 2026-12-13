# FlightQuant evergreen push: runbook

Trigger: the owner says "next evergreen push" (or similar). Ongoing, never "done".
Goal: topical authority on US air travel: free data pages people bookmark, plus reference pages that are
the best plain-English explanation of their topic. Written so any model can run it.
Model: DollarQuant `pipeline/evergreen/` (read-only reference; never edit another site from here).

## Each push (about 30-45 min)

1. **Sync.** `git log --oneline -15` and the last line of `log.md`: what changed since the last push.
2. **Data refresh + facts.** `python3 scripts/fetch_data.py` (FAA, METAR, TSA incl. prior year, SEC; or a
   subset: `fetch_data.py tsa sec`), then `npm run build && python3 scripts/check_facts.py`. Passenger-rights
   figures live in `src/data/facts.ts` (cite the CFR / EUR-Lex / CAA page); `python3 pipeline/news_qa.py` also
   flags EU261/UK261/DOT figures that contradict it. Fix every hit.
3. **Repeated text.** `python3 pipeline/evergreen/dupe_check.py dist airports airlines calculators guides news -v`.
   Gate: no paragraph on 3+ pages of a section except nav/cross-link cards and live-data status lines.
   Remove template prose at its source (`src/lib/companies.ts`, `src/lib/airports.ts`, page templates).
4. **Duplicates.** Two pages answering the same query: keep the one with more inbound links, 301 the other in
   `public/_redirects` (both `/old` and `/old/`). None found on 2026-12-13.
5. **P1 slice** (one data page per push, see priorities) and **P2 slice** (rewrite the next pages in
   `queue.md`; launch writer agents in parallel, 3 slugs each, prompt: "Follow
   pipeline/evergreen/DEEP_BRIEF.md exactly for these slugs in section <s>: a, b, c. Today is YYYY-MM-DD.").
   Writers may use WebFetch/WebSearch for primary sources; never the owner's Chrome; never work around a
   blocked site (403/401): use another official source or drop the claim.
6. **Review.** `npm run build && python3 pipeline/evergreen/check_deep.py`. Spot-read 2 pages end to end and
   redo one worked example's arithmetic. Fix or drop anything wrong.
7. **Ship.** Commit only your files with the Peter Foy identity and the Co-Authored-By trailer. Deploying and
   pushing are the owner's main chat's job.
8. **Log.** One line in `log.md`: date, push #, facts fixed, merges, pages rewritten, data page, commit.
9. **Report** in plain words: what changed, what's next, counts left.

## How thin pages work
- `src/lib/deep.ts` `THIN_PAGES` lists pages measured under 250 unique words. They render
  `<meta name="robots" content="noindex, follow">` and are left out of `sitemap-index.xml`.
- A rewrite is `src/data/<section>-deep/<slug>.json` (schema in DEEP_BRIEF.md). When the file exists the page
  renders the deep sections (with "Last reviewed") and is indexed again automatically. Remove the slug from
  `THIN_PAGES` only if the page is rewritten some other way.
- To cover a new section (e.g. airports): add a glob + `DEEP` entry in deep.ts, a `SECTIONS` entry in
  check_deep.py, and render `getDeep(...)` in that page template the way `airlines/[ticker].astro` does.

## Priority order

- **P1. Free data pages** built from public data the site already pulls (each: today's number, change vs
  last week / last year, multi-year chart, history table, "what moved it" linking our news, what it means
  for a traveler, methodology + source, dated):
  1. **TSA checkpoint volume tracker** (`/tsa/`): `src/data/tsa_daily.json` now has 2026 + 2025 daily counts
     (TSA publishes earlier years at tsa.gov/travel/passenger-volumes/<year>; add 2019 for a pre-pandemic
     baseline and 2024 for a 3-year chart). Add: YoY by day (same weekday), 7-day and 28-day averages vs last
     year, YTD total vs last year, top 10 busiest days, holiday-period comparisons (Thanksgiving week,
     Dec 18 to Jan 4), monthly totals table.
  2. **Airline 10-K financials tracker** (`/airlines/`): extend `pull_sec_companies` to keep 5 fiscal years
     per company (revenue, net income, operating cash flow, cash) from the same XBRL companyfacts file; add
     revenue and margin history charts, YoY change, quarterly 10-Q revenue for the six US airlines.
  3. **Hub delay & weather board** (`/airports/`): persist FAA delay programs and METAR categories to a
     rolling history file each fetch (e.g. `faa_history.json`: per hub, hours under a ground stop / GDP /
     non-VFR in the last 7 and 30 days); show today's programs, worst hubs this week, and a 30-day strip.
     Count only `kind: delay|closure` (GA/VTOL/curfew NOTAMs are not disruption).
  4. Later: BTS on-time performance by airline and airport (transtats.bts.gov monthly), DOT Air Travel
     Consumer Report complaints, FAA aircraft registry fleet counts.
- **P2. Rewrite thin pages** (about 12 per push, `queue.md`). Start with the 7 noindexed airline profiles.
- **P3. Guides:** add new reference guides only where a real query has no good answer on the site (e.g.
  DOT refund rules for a cancelled connection, how FAA ground delay programs assign EDCTs, TSA PreCheck
  vs Clear). Same bar as DEEP_BRIEF.
- **P4. Calculators/tools:** extend existing ones (fare-class refund checker, hub connection-risk estimator
  from METAR + FAA history) before adding new ones.
- **Every push:** facts sweep, repeated-text check, duplicate check.

## Tips for other models running this
Use the site's own data files and facts.ts for figures; cite the primary source; include a worked example;
check an existing page doesn't already cover the topic before adding one; never add templated sections to
many pages at once (that is what made pages thin in the first place).

# FlightQuant: Category King Spec (Dec 13, 2026)

One page. Additive only: nothing here removes or rewrites what works. Same bar as every Quant site:
follow the leaders, build big data assets from official free sources, no thin pages.

## Who leads, and what we take from each
| Leader | What they own | Our version (free, official data) |
|---|---|---|
| Cirium / FlightAware | Monthly on-time rankings, delay tracking | **/on-time/** tracker from BTS on-time data (airline + airport rankings, delay causes, cancellations), plus live FAA status (have) |
| TSA.gov + news reprints | Checkpoint counts | **/tsa/** tracker (DONE, push 1) |
| Airbus / Boeing O&D pages, Aviation Week | Orders and deliveries | **/orders-deliveries/** monthly tracker (Airbus page reachable; Boeing O&D URL needs a working official link) |
| Airline Weekly / Skift Research | Airline financial comparisons | **/airlines/** scorecard from 10-K/10-Q (have 8 deep pages; add quarterly unit revenue, CASM, margin table) |
| The Points Guy | Loyalty value | Points value calculator (have points-cpm), loyalty program change log built from our Passenger Rights & Loyalty desk |
| Simple Flying / Aviation Week | Fast news | News desk (6 desks, primary source only) |
| DOT Air Travel Consumer Report | Complaints, bags, wheelchairs | BLOCKED: transportation.gov returns 403. Do not work around. Revisit if BTS publishes the same tables on transtats. |

## Build order
1. **On-time performance tracker** (P0, LIVE Dec 13 with Sep 2025 to Aug 2026). BTS monthly files at transtats.bts.gov/PREZIP (reachable, through Sept 2026).
   Hub page: latest month airline ranking (on-time %, cancel %, avg arrival delay), top 30 airports, delay
   causes split, 12-month trend. Feeds airline and airport pages later. Monthly refresh in fetch_data.py.
2. Airport pages: wire the deep mechanism, add each airport's on-time row and trend (queue.md P2).
3. Orders and deliveries tracker (Airbus monthly; Boeing once an official source is reachable).
4. Airline quarterly scorecard table.
5. Remaining airline deep pages: UAL, LUV, ALK, JBLU.

## Headline rule (news)
Who did what, with the key number inside. Banned: a bare number at the front, and the "Stat: Tag" colon
formula. Enforced by news_qa.py from Dec 13, 2026. 14 old headlines rewritten (slugs kept).

## Guardrails
- Every page carries computed numbers from a named official file, a method note and a worked example.
- No page per airline-airport pair or other programmatic stubs. Hubs first, detail only where data is deep.
- 403 means use another official source, never a workaround.

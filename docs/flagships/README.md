# FlightQuant product desk

**Phase 2 closed December 24, 2026.** The current release includes the [airport code directory](/airport-codes/), FAA and weather reports, airport and airline comparisons, hourly departure history and traveler help. The directory uses 435 public-use airports flagged for scheduled service in the December 24 FAA NASR file. Regenerate the data with `scripts/airport_directory.py`. The CSV and directory share one dataset.

The [departure comparison](/on-time/#all-departures) includes search by airport name, code or city and a [CSV of 360 observations](/on-time/airport-departures.csv) across 30 airports from September 2025 through August 2026. Scheduled departures and on-time percentages retain DOT Table 5 precision and direct PDF page links. No route rankings are inferred. Run `python3 tests/release-feeds.py` and `node tests/release-assets.mjs` after building.

The watchlist, saved pairs and change notices were retired. Old watchlist URLs lead to the on-time tool. Route rankings remain unpublished where evidence was insufficient. The original estimates, local checkpoints and next actions below are historical.

## Archived planning notes

[Phase 2 archive](PHASE2.md) · [Competitive review](COMPETITION.md)

December 14, 2026 · Phase 1 · A0–A3 built locally, validation open · 1 of 8 outcomes accepted under this new scorecard. Several products already operate. The [airport pilot](airports.html) runs locally. [Production release](PRODUCTION.md) verified on flightquant.com on December 14. Checkpoint A remains open. B0 through B3 tested on fixtures. C0 through C3 built locally. Checkpoint C remains open. D0 through D3 built locally. M7 passes locally. Manufacturer coverage remains open. E0 and E1 built locally. E2 rehearsed with live-browser review open.


## Git checkpoints

Save a named local checkpoint after each sprint. Check for concurrent edits and use a separate index and checkpoint branch when the newsroom shares the working tree. Keep the active branch and staging area intact. Exclude credentials, caches, staging files and generated builds. Review the file list and record the commit ID.

Back up to a verified private GitHub destination every three to four sprints, before major architectural changes or deployments, and at the end of long sessions. Check the destination and visibility before each push. Compare the remote commit ID with the local checkpoint. If no private destination is authorized, retain the local checkpoint and report the gap. The public origin exposes branch history including any unpublished material. A checkpoint does not authorize publication or deployment.

## Why this publication exists

Peter runs a portfolio of independent, free, specialist publications. At MLQ, timely reporting finally earned meaningful ad revenue after years of financial software development. The portfolio hypothesis is that news can introduce readers to durable data products worth using between headlines. Agents can build quickly. Spend that capacity on deeper historical coverage, better comparisons, verification and maintenance. Keep useful existing products and evergreen work. Publishing continues separately. No commitments about rankings, traffic or revenue.

**The reader promise** is to help Americans choose a more reliable flight, make sense of disruption and understand the airlines behind the trip.

A Chicago traveler finds an airport disruption story. They can check the timestamp and scope, follow an official link about their flight, then compare O’Hare and Midway before booking their next trip. A reporter covering an airline’s earnings can check what happened to its on-time record, capacity and costs that quarter. These journeys share carrier and airport identities, dates and sources. They need different front doors.

FlightQuant owns flight operations, passenger outcomes, network economics and industry reporting. PointsQuant owns redemption strategy, transfer bonuses and loyalty valuations. Keep the existing points calculator and explain relevant program changes here. DollarQuant can cover broader consumer money topics. No automatic cross-site links. Any portfolio referrals come later with owner approval and a specific reader benefit.

## Phase 1 decisions

| ID | Reader question and starting position | Acceptance test |
|---|---|---|
| M1 | Which departure airport fits my priorities? Interactive and script-free comparisons, 15 profiles and monthly changes built locally. All 360 schedule counts and rounded departure shares verified. Flight archives and browser checks open | Compare 30 covered airports over a common period, including cancellations, sample sizes, severity and monthly variation. Reproduce the Chicago case and link 15 existing profiles. |
| M2 | What is happening at my airport? Dated reports, sampled FAA history and 15-hub map built locally. Chrome verified keyboard access, filters and table parity. Sustained refresh remains open | Every status surface distinguishes current, expired, missing and restricted observations. Show source time, impact scope, change history where observed and official next steps. |
| M3 | Which nonstop or departure window has worked better? Six-direction coverage and route weighting tested on fixtures. Offline explorer and shared-month rules tested on fixtures. DOT time-band checks built for 13 months. Raw verification and real coverage pending | Compare direction, operating carrier and scheduled local hour bands in one explorer. Show coverage, arrival tails and cancellations. Suppress sparse comparisons and reconcile totals. |
| M4 | When is the system busiest? Thanksgiving calendar and weekday baselines verified locally. 219 travel windows tested. Browser checks and measured repeat use open | Align equivalent holidays and weekdays, explain archive gaps, reproduce a prior peak and publish a calendar readers can revisit. |
| M5 | What changed for passengers? Dated nonstop check and regulator handoffs tested locally. Local worksheet and carrier plans tested in simulation. Browser and print review open | A dated disruption checklist routes representative trips to official evidence, relevant carrier commitments and a locally printable record. Verify rules and exceptions before release. |
| M6 | Who is ordering and receiving aircraft? Eight Airbus monthly statements through November, six individual dated posts and three quarterly reconciliations built. Boeing quarterly SEC disclosures checked through September. Year-to-date checks and two-way reporting links tested. Monthly gaps remain | Reconcile manufacturer monthly activity and revisions, show definitions, expose missing coverage and explain a change from source to customer or model. |
| M7 | How are airlines performing financially and operationally? Passed locally. Eight quarters and two rolling years for four issuers paired with domestic operator results, filing reconciliations and dated source links | Four comparable carriers initially, eight fiscal quarters where verified, unit definitions and reconciled examples, with separate parent and operator scopes. |
| M8 | What changed since my last visit? Local watchlist tested across 13 DOT editions with 30 airports, 12 operating airlines and year-over-year comparisons. Browser review pending | Save a local shortlist, return across two snapshots, see material changes with evidence, remove all saved data and recover gracefully when storage is disabled. |

## Sequence and checkpoints

Allow roughly 22–28 focused passes. This is a working estimate. Prioritize a verified user outcome over pass count. Existing evergreen work can advance in parallel if file ownership is clear.

### A · Trust and choice, 5–6 passes

- A0 (local implementation complete, browser checks pending). Correct the status language and freshness model across existing pages. See [the build brief](AIRPORTS.md). This protects travelers immediately.
- A1. Build the production comparison on the current on-time hub. Preserve rankings and existing inbound links. Provide a server-rendered example and progressive enhancement.
- A2. Connect existing airport profiles, starting with Chicago and New York. Coordinate with the evergreen team on deep sections. Expand verified history to all 15. Test a visitor moving between a story, profile and comparison.
- A3. Make BTS refresh repeatable and produce month-to-month changes with raw denominators. Show the largest credible movements and link actual reporting. Add observed FAA change history only after collecting dated snapshots.
- Checkpoint A. M1 and M2 can stand alone. Test on a phone, with scripts disabled, a stale build and a feed failure. Pause for a short progress report.

### B · Before booking, 4–5 passes

- B0. Extend scripts/bts_ontime.py in a separate output. Stream reporting-carrier records, retain Origin, Dest, scheduled local departure block, operating identity where supported, cancellation, diversion and actual arrival delay. Validate 2400, missing times, overnight arrivals and schedule changes. Derive percentiles from distributions.
- B1. Test ORD→LGA and the return separately, then a short West Coast market and a longer transcontinental market. Establish source coverage before promising any route. Compare scheduled counts, completed arrival punctuality, 60+ minute delays and cancellations. Show how route mix affects broad rankings.
- B2. Prototype minimum 100 schedules across three distinct months per annual comparison cell. Validate sensitivity and publish the rule. Show counts without a winner when evidence is weak. No missed-connection probabilities from unlinked legs.
- B3. Add a departure-window explorer, shareable filters and a printable shortlist. Keep route permutations out of the index. Checkpoint B closes M3 once monthly partitions reconcile and a reader can explain the tradeoff.

### C · Travel day, 4–5 passes

- C0. Extend /tsa/ with Thanksgiving-relative days, matching weekday baselines and daily coverage flags. Keep national screenings separate from terminal wait times. Test partial years, leap years and missing holidays.
- C1. Let readers compare travel windows against prior peaks. Link airport-specific information only from verified local sources. Measure repeat use around one holiday.
- C2. Audit the existing compensation calculator against current official rules, effective dates, jurisdiction, operating carrier, itinerary and alternatives accepted. Separate refund, care and compensation. Unresolved cases go to official guidance. Respect blocked sources.
- C3. Add a printable timeline and receipts checklist. Keep documents, booking codes and passenger details off the server. Checkpoint C closes M4 and M5 after edge-case review.

### D · Industry desk, 5–7 passes

- D0. Start orders and deliveries with one accessible official manufacturer series. Keep release date, activity month, aircraft family, customer, gross orders, cancellations, net orders, deliveries and backlog separate. Track revisions and undisclosed customers. Add Boeing after source verification. Show single-source coverage until then.
- D1. Reconcile a monthly release to year-to-date, document adjustments and connect fleet announcements to delivered aircraft only with evidence. Link reporting from both directions.
- D2. Begin with AAL, DAL, UAL and LUV filings. Preserve accession, company, period and restatement versions. Verify quarterly versus cumulative values. Compute margin, revenue per available seat mile and cost per available seat mile with explicit units. Missing metrics stay blank.
- D3. Link issuer profiles to operator outcomes with dated crosswalks. Share a quarter, keep scopes explicit and avoid causal claims about delays and profits. Checkpoint D closes M6 and M7 independently.

### E · Return visits, 4–5 passes

- E0. Stable IDs and dated observations support local airport, route and carrier saves. Surface changes since last seen and explain stale or partial feeds.
- E1. Publish a weekly evidence-based review using verified movements, comparable periods and source links. Let newsroom editors select links and interpretations. No automated duplicate story generation.
- E2. Run refresh, correction and rollback drills, audit mobile accessibility and performance, check source links and hand off maintenance. Checkpoint E closes M8. Phase 1 ends when all eight outcomes pass or Peter explicitly revises scope.

## Measurement and later bets

Review weekly by entry type. Track comparison starts to second airport selected, period changes, article-to-tool visits, official handoffs, saves and repeat use where privacy settings allow. Track feed age, suppressed rows and corrections alongside engagement. Exclude test runs. Record sample sizes before shifting priority. No analytics were installed in this sprint.

If travelers compare often, test historical itinerary fares, airport access costs and schedule frequency. If industry users repeatedly export tables, explore licensed downloads and professional alerts. Other candidates include accessible travel outcomes, baggage trends and verified route-launch history. Revisit blocked datasets only through permitted public channels. Do not promise live fares, aircraft tracking or real-time alerts without appropriate feeds.

## Release log

2026-12-14 · Baseline audit, offline 30-airport pilot and tests complete. No production acceptance yet. A0 began with FAA and METAR freshness fixtures and the ATL page.

### 2026-12-14 · A0 · Dated airport reports

- Updated the shared board, homepage, airport directory, 15 profiles, search, metadata, methodology, FAQ and tool links. Four old airport board promotions use dated links at render time. News records, publishing, scheduling and concurrent data files remain untouched.
- [FAA XML](https://nasstatus.faa.gov/api/airport-status-information) sampled at source times 14:32:11 and 14:33:05 UTC. The first sample yielded 11 airport events. Airspace flow programs have separate scope. [FAA guidance](https://www.fly.faa.gov/fly/flyfaa/plaintext.html) directs flight-specific questions to airlines. New exports identify our monitored hubs. Legacy snapshots without a coverage list only support positive matches on profiles. ATL can show unavailable until a validated refresh.
- [NOAA METAR data](https://aviationweather.gov/data/api/) returned 15 of 15 stations in a separate temporary sample. The 20 ATL observations over 12 hours had gaps of up to 60 minutes. The 13:52 UTC observation carried a 14:00 report time. Use obsTime or a matching raw timestamp on older data. FlightQuant expires FAA reports after five minutes and weather after 90 minutes. These provisional windows describe our display policy. Neither source guarantees that cadence.
- Failed refreshes preserve prior times and mark stale data. Tested partial station loss and racing writes. No source refresh ran against tracked data. Existing static pages recalculate age without polling for new data.
- Passed npm run build (99 pages), node tests/status.mjs (17 surfaces and compiled timer/resume logic), python3 -m unittest discover -s tests, python3 tests/render_status.py (three isolated builds covering ATL, MCO and SEA), targeted strict TypeScript checks, scripts/check_facts.py and pipeline/evergreen/check_deep.py (8/8). Evergreen dupe_check.py found 10% repeated airport copy and no thin airport pages. One news item was under 250 unique words. The pilot passed 390 simulated renders.
- Scorecard remains 0/8. M2 needs observed history in A3 and browser checks at checkpoint A. No browser was available for 320px, desktop or keyboard testing. Static HTML was checked independently of scripts.


A0 follow-up · Verified the legacy FAA and METAR transition. Reject regressions against the original source times even before the first new-format refresh. Six Python tests passed, including a December to January rollover.
### 2026-12-14 · A1 · Airport comparison

- Added the server-rendered Chicago comparison to /on-time/ alongside the existing rankings. Added all 30 origins, monthly history, city presets, swap and share controls. Missing or duplicate months suppress affected periods. Unknown departures remain visible.
- Checked the [BTS delay definition](https://transtats.bts.gov/homedrillchart.asp) and [FAA airport directory](https://www.faa.gov/airports/planning_capacity/passenger_allcargo_stats/passenger/arp-cy2025-commercial-service-enplanements.pdf). Reproduced the September 2025 through August 2026 worked example from the existing extract. ORD 70.97% versus MDW 69.55% on time per scheduled flight, 2.80% versus 1.52% cancelled. Raw archive verification remains in A3.
- Passed 99-page build, typed helper checks and node tests/departures.mjs including 390 pilot comparisons, compiled controls in a simulated DOM, link round trips, static markup and changed membership. No connected browser. Keep mobile, keyboard and screen reader checks open. M1 pending, 0/8 accepted.

### 2026-12-14 · A2 · From the airport board to booking history

- Added 12-month departure counts, cancellation shares, mean delay when late, monthly range and expandable tables on the 15 existing profiles. These sit below the dated FAA and METAR reports. Chicago, New York, Dallas and South Florida have local comparisons. Other profiles name the closest sample airport by annual scheduled count as a volume benchmark.
- Verified the LaGuardia and San Diego delay story links to the board, then to LGA and its JFK comparison. node tests/profile-history.mjs checks all 180 monthly rows and 18 comparison links in built HTML. No newsroom or dataset edits. Without scripts the hub shows its default Chicago comparison and each airport retains its own full table.
- Isolated npm run build generated 99 pages. The A0 and A1 suites, pilot, fact checks, strict helper checks and 8 deep files passed. Evergreen duplication measured 9% at airports and 7% at airlines, with no thin pages in either group. One existing story was under 250 unique words. Visual, keyboard and screen reader checks still open. No release or outcome acceptance yet.

### 2026-12-14 · A3 · Monthly changes and archive review

- Added all 30 July to August 2026 changes to /on-time/ with raw schedules, on-time counts, cancellations and links to the reporting section. ATL rose 9.34 points and SAN fell 3.45 points on the scheduled-flight measure. The editorial floor is 5,000 schedules per month and complete departure classifications. All 30 qualified. This describes the two-month sample only.
- [BTS staging and evidence](BTS.md) covers replay, revision review, cache integrity, source dates, rollback and the unsuccessful official download. The monthly carrier totals across 12 months reconcile to 7,049,869 flights. The hub discloses one unclassified arrival and the 31,630-minute gap between late minutes and attributed minutes. September 2026 remains outside the site. No tracked BTS refresh or deployment.
- Verified the concurrent FAA history integration against its dated samples and synthetic changes. The history describes observed listing differences only. Verified a 99-page build, Python suites, compiled status controls, static failure builds, 390 comparison cells, 180 airport months, 30 movement rows, pilot, strict helper checks, facts and all eight deep profiles. Duplication was 9% at airports and 7% at airlines, with no thin pages in either. One news story remains under 250 unique words.
- M1 and M2 stay open. No connected browser was available. All 13 TranStats downloads reset, leaving the raw archive and revision checks open.

### 2026-12-14 · A3 follow-up · Verified report changes

- Added 11 adjacent monthly comparisons on each of 15 profiles. All 165 pairs passed independent checks against scheduled counts. These rates use the same 5,000-flight threshold as the hub.
- Collected [seven original FAA reports](faa-samples/) from [FAA NAS](https://nasstatus.faa.gov/api/airport-status-information) between 15:40:10 and 15:46:08 UTC. All seven replayed against their saved SHA-256 hashes and parsed records. The 15:46:08 report included a Miami thunderstorm ground stop absent at 15:45:14. Both listed an Orlando ground stop. The listed end of 11:45 am EST was 16:45 UTC. No inference about actual start, end or individual flights.
- Run python3 scripts/record_faa.py manually to append a sample to src/data/faa_history.json. The script deduplicates source times and preserves prior samples on failure. The archive is independent of the newsroom feed. Up to five recent comparisons are visible. No schedule added.
- [Final BTS retry](bts-retry-2026-12-14.json) with the added date, delay and cancellation checks again retrieved zero of 13 archives. No candidate created. Tests of successful archive processing used synthetic ZIPs. Browser discovery still returned no connection. Keep M1 and M2 open.

### 2026-12-14 · Checkpoint A · Partial verification

The [fresh archive attempt](checkpoint-a-retry.json) validated zero of 13 ZIPs after connection resets. The isolated 99-page build passed the comparison, history, movement and compiled status suites. The static ATL, MCO and SEA builds passed expired, failed and missing feed cases. Browser discovery returned no connection. Keep M1 and M2 open for raw reconciliation and 320px, desktop, keyboard, screen reader and no-script browser checks. No change to public data.

#### Checkpoint A follow-up · Script-free comparisons and keyboard access

- Added a native disclosure for each airport on /on-time/#all-departures. Multiple airports can remain open together. All 15 profiles link to their matching history when scripts are disabled. The interactive comparison still opens a shared selection with JavaScript. Without scripts it identifies the default example and links to the directory.
- Added skip links, labelled focusable table regions, visible focus and narrow-screen header wrapping to the airport tools. Weather filtering appears only after initialization and announces match counts. Clear restores all stations and returns focus to the search field.
- After npm run build, node tests/checkpoint-a.mjs checked eight measures on all 390 static rows directly against the local monthly counts, all profile targets, keyboard markup, fragment targets and the compiled weather filter. All 99 pages passed the fact audit. Prior suites and three isolated status builds passed. These checks cover HTML and simulated interactions. Actual browser, phone and assistive technology verification and raw BTS reconciliation remain open. No publication.

### 2026-12-14 · B0 · Monthly route evidence

- Added an optional [route partition](ROUTE-CELLS.md) to the validated row stream with independent external output. One service contributes to one direction, reporting identity and origin-local scheduled hour. Missing times remain countable. Signed minute histograms preserve early arrivals and support pooled percentiles. Kept operator identity unresolved beyond the reporting certificate.
- The 16 Python tests passed, including a two-month synthetic replay, carrier and origin reconciliation, midnight and overnight arrivals, a changed schedule, absent times, conflicting delays, and rejection of an invalid second month without partial output. No real route statistics published. M3 remains open, 0/8 accepted.

### 2026-12-14 · B1 · Directional coverage review on fixtures

- [Review command and definitions](ROUTE-CELLS.md) cover ORD/LGA, SFO/LAX and JFK/LAX in both directions. Each direction has separate carrier, network, month and scheduled-hour evidence. The report shows raw cancellation, completion and 60-minute tail counts and their rate denominators. A missing market-month stays null. The reader-facing comparison remains on hold.
- All 18 Python tests passed, including a synthetic six-direction replay with a missing market-month, unequal direction outcomes and a pooled tail. The audit rejected a modified partition, duplicate cells and inconsistent national counts. Rechecked the concurrent static directory against 390 cells, the 99-page build, failure fixtures, all seven Node suites, facts and eight deep files. Browser checks and actual BTS coverage remain open. No public flight or route data changed.
- M1, M2 and M3 remain open. No official archive months were available in the external cache. No interpretation of synthetic outcomes as real carrier or route reliability.

#### B1 follow-up · Matched directions and archive reconciliation

- Extended the shared market review with an optional staged archive check, monthly carrier counts, DOT identifiers and [a route-mix demonstration](ROUTE-CELLS.md#synthetic-annual-demonstration). Changing only direction weights reversed the pooled result in a 2,400-schedule synthetic replay. Missing months, zero completions and unclassified outcomes are excluded from matched comparisons.
- The [B1 BTS attempt](b1-archive-attempt.json) returned 13 connection resets. The baseline hash was unchanged. All market reports remain review-only. No real route claims or public data changes.
- Passed 21 Python tests, including rejection of changed candidate hashes, carrier totals, airport totals and archive provenance. The 99-page build, seven Node suites, pilot, isolated failure builds, facts and eight deep profiles passed. Evergreen checks found 9% repeated airport copy and 7% at airlines, with no thin pages in either group. M3 remains open.

#### B2 · Annual comparison eligibility and sensitivity

- Added the proposed FlightQuant rule to the local methodology page and [tested matched samples](ROUTE-CELLS.md#b2-shared-month-comparisons). Each option needs 100 schedules in at least three shared months. Arrival comparisons add outcome count and completeness checks. Keep counts and reasons for suppressed comparisons.
- Three of seven constructed pairs passed the default schedule rule. Dropping one busy month reversed a separate synthetic comparison. The review flags this sensitivity. No winner, real-world coverage estimate or route results published.
- The [archive retry](b2-archive-attempt.json) verified 0 of 13 months after connection resets. The BTS directive returned HTTP 403. Retained previously checked field definitions and verified the baseline hash. M3 remains open, 0/8 accepted.
- Passed 27 Python tests, 99-page build, rendered methodology check, seven Node suites, pilot, isolated failure builds, facts and eight deep profiles. Repeated copy remained 9% at airports and 7% at airlines. One existing news page has fewer than 250 unique words. Newsroom unchanged.

#### B2 follow-up · Monthly weighting and reader examples

- Added [equal-month sensitivity](ROUTE-CELLS.md#how-monthly-weighting-affects-a-comparison) to the route audit. Four fictional examples on /methodology/#route-examples demonstrate one influential month, limited overlap, missing outcomes and a weighting reversal. The reviewed example moves from +17.5 points pooled to −8.3 with equal monthly weights. Both rates describe invented inputs only.
- Rechecked the combined work in an isolated 99-page build. All 30 Python tests, eight Node suites, pilot, isolated outage builds, fact checks and eight deep profiles passed. Static examples work without scripts. No connected browser was available. A second BTS staging run returned the same 13 resets. Real route coverage and B2 threshold sensitivity remain unverified.

#### B3 · Offline departure-window explorer

- Built a [local review file](ROUTE-CELLS.md#b3-offline-explorer) with direction, time and reporting carrier filters, versioned sharing, a printable shortlist, evidence warnings and script-free tables. Outputs stay outside the site. No route URLs or newsroom changes.
- Passed 32 Python tests including an annual archive replay, 60 simulated comparison views, the 99-page build, nine Node suites, airport pilot, isolated failure builds, facts and eight deep profiles. Repeated airport copy stayed at 9%, airlines at 7%. One existing news item remains under 250 unique words.
- M3 remains open. Official BTS partitions, operating identity, reader comprehension, real browser and print checks remain outstanding. No connected browser was available. No real route claims.
- C0 preparation matched all 1,440 stored daily screenings to [official TSA tables](tsa-calendar-check.json). December 11–13 were available only at TSA. The local snapshot was unchanged.

- Script-free review checked all 60 directory targets and 180 measure rows against the paired results. Local fragment versions include both report contents and source identity. The archive fingerprint remains available independently for traceability. The [B3 archive retry](b3-retry.json) returned 13 resets. Keep the fixture separate from public data.

#### C0 · Thanksgiving calendar and daily coverage

- Added /tsa/#thanksgiving to the existing tracker. The script-free calendar aligns Tuesday through Monday around each Thanksgiving and discloses every reference count. FlightQuant compares the same weekday two to five weeks earlier. Other holiday totals now distinguish gaps from dates beyond the snapshot.
- [Reproduction steps and example](TSA.md) and [TSA archive check](tsa-calendar-check.json). The four complete Thanksgiving weeks peaked on Sunday. The November 30, 2025 count of 3,134,613 was 16.4% above its four-Sunday baseline. National screening counts cannot establish a terminal wait. Retained the December 10 data cutoff and left the three newer source dates for the coordinated refresh.
- Passed 28 rendered days and 112 reference counts, leap day, ties, missing holidays, incomplete years, invalid inputs, targeted strict TypeScript, 99-page build, ten Node suites, pilot, 32 Python tests, facts and eight deep profiles. Repeated airport copy stayed at 9%, airlines at 7%. One existing news item remains under 250 unique words. Browser checks and M4 acceptance remain open. No deployment.

- C0 follow-up checked rolling and year-to-date spans. The 344 days through December 10 had 845,576,180 screenings versus 852,923,240 over the same weekdays 52 weeks earlier. Missing dates now suppress affected totals and changes. Run `node tests/tsa-spans.mjs` after the build. Both TSA suites, targeted strict TypeScript and the 99-page build passed.

#### C1 · Local screening guidance and comparison audit

- [C1 travel windows](TSA.md#c1-travel-windows) compare four holidays with the highest earlier complete total for the selected dates. The script-free Thanksgiving example shows a busier Sunday in 2025 alongside a three-day total 4,057 below 2024. Tested shared selections, missing samples, ties, date rollover and disabled history. The [aggregate return calculation](TSA.md#holiday-return-visits) has synthetic tests only.

- Verified airport pages for ORD, MDW, DEN, DFW, PHL, SEA and SFO on December 14. Removed queue predictions from national volume commentary. Run `node tests/checkpoint-links.mjs` after building to verify the seven destinations. The merged 99-page build, both TSA suites and travel controls passed. Independently replayed 219 date selections across 876 annual comparisons against the daily snapshot.
- Holiday return use remains unmeasured. For the December 18–January 4 period, count consenting readers who use the comparison on at least two distinct local dates divided by those using it at least once. Exclude staff, automated tests and same-day reloads. Report sample size and eligibility. No tracking added.

#### C2 · Refunds, care and compensation

- [Audited the existing calculator](PASSENGER-RIGHTS.md) against US DOT, EU and UK official guidance and legal texts. Separated revised schedules, expected departure delays and actual arrivals. Removed assumed payouts and updated linked descriptions. The existing calculator URL, official sources, worked examples and FAQ remain available. No newsroom changes or deployment.
- Check operating licence, itinerary, date, alternative accepted, cancellation notice, merchant and cause. Results can flag overlapping regimes. Current calculations cover ordinary nonstop bookings disrupted May 16, 2024 through December 14, 2026. Other dates, complex journeys, disputed events, cancellation timing and the exact UK long-haul four-hour amount need individual review. The audit records inconsistent DOT and EU summaries.
- Passed 99-page build, targeted strict TypeScript, 14 Node suites including the compiled form simulation, airport pilot, 34 Python tests, facts and eight deep profiles. Airport and airline repetition stayed at 9% and 7%. One existing news item remains under 250 unique words. M5 stays open for the local record, carrier handoffs and browser checks.

- [C2 follow-up and carrier plan audit](DISRUPTION-AUDIT.md) separated earlier departures from later arrivals, the 2024 transition, unaccepted vouchers, no-offer cancellations, accessibility changes and flown downgrades. Checked 90 entries against DOT’s text alternative and six plans against airline terms. The 99-page build, targeted strict TypeScript, compiled form, six plans and 144 route and threshold combinations passed. Run `node tests/carrier-care.mjs` after building. M5 still needs the integrated worksheet review and browser checks.

#### C3 · Integrated disruption worksheet review

- Checked the combined calculator, nine-airline comparison, six service plan summaries and printable record. A duplicate carrier section surfaced during integration and was removed. The 99-page build, targeted strict TypeScript, facts and passenger, carrier and worksheet suites passed. Run `node tests/disruption-page.mjs` to check anchors, controls, the print script and 400 mixed-currency receipts independently.
- Exercised overnight arrival, print events, invalid expense focus, clearing and leaving the page in a simulation. This does not certify browser behavior. Checkpoint C remains open for phone, keyboard and actual print review, and M4 still lacks observed return use. No tracking, publication or deployment.

- [Worksheet checks](DISRUPTION-AUDIT.md#c3-record-and-checkpoint-c) cover ten events, eight evidence items, four currencies and no submission or persistent storage. The full audit also passed 34 Python tests, the airport pilot and eight deep profiles. Airport and airline repetition stayed at 9% and 7%. One existing news item remains under 250 unique words.
- D0 preparation located [Airbus monthly downloads](https://www.airbus.com/en/products-services/commercial-aircraft/orders-and-deliveries). The [November 2026 workbook](https://mediaassets.airbus.com/pm_38_947_947739-h1goby9oq3.xlsx?fileName=orders-and-deliveries-november-2026.xlsx) passed ZIP integrity and has 13 sheets. Temporary file /private/tmp/fq-d0-2026-11.xlsx, SHA-256 0f0d27b2264972efcf32761e504e750fa1a6bbf1f2090dda50c736a7d860f6c1. No aircraft figures accepted yet.

#### D0 · Commercial aircraft activity

- Added /aircraft/ to the local site, search, footer, issuer directory and sitemap. [Evidence notes](AIRCRAFT.md) explain the scope. The previously staged Airbus workbook was excluded following the terms review. The board uses selected manufacturer statements and public issuer releases. Boeing remains outside coverage.
- Verified seven monthly observations through November 2026. Missing January, February, April and May remain visible. Exact monthly posting dates are unconfirmed and three links lead to changing company feeds. Q3 reconciles to 288 gross orders, four inferred cancellations, 284 net and 196 deliveries. Footnote 1 reconciles the two-aircraft September backlog residual. Tested a fictional correction without changing the source snapshot.
- Passed 100-page build, aircraft controls and full Node suite, 34 Python tests, airport pilot, facts and eight deep profiles. Repeated airport and airline copy remained 9% and 7%. One existing news item remains under 250 unique words. M6 is open. No publication or changes to news records.

#### D1 · Year-to-date activity and fleet evidence

- [Cumulative checks](AIRCRAFT.md#d1--cumulative-checks-and-fleet-milestones) reproduce September from H1 and three monthly statements. Calculated through November, 1,399 gross orders and 709 deliveries. Missing months interrupt the calculation until an issuer release restores it. Tested corrections, omitted months and recovery.
- Added separate Air India, Lufthansa Group and KLM milestones. Two stories link both ways. News records retained their original checksum. No publication.
- Passed strict aircraft helper type check, 100-page build, Node suites, 390 simulated airport renders, 34 Python tests, facts, eight deep profiles and diff checks. Airport and airline repetition stayed at 9% and 7%. One existing news item remains under 250 unique words. M6 stays open for durable source checks, four month gaps and revision review.

#### D1 follow-up · Boeing quarterly disclosures

- Added [Boeing Commercial Airplanes](BOEING.md) to /aircraft/ using three earnings releases and three 10-Qs from EDGAR. Quarter-by-quarter checks cover 12 program figures and 475 deliveries through September, including 19 intercompany transfers. The 737 accounts for five of the ten fewer deliveries from Q2 to Q3. The December FedEx announcement links both ways without assigning a booking or delivery month.
- The 100-page build, 19 Node suites, targeted strict TypeScript, 34 Python tests, facts, eight deep profiles and all three reciprocal story links passed. News data matched the original snapshot. M6 is still open. Keep Boeing monthly activity unavailable, preserve the four Airbus gaps and verify reuse rights before any publication. No manufacturer files entered the site.

#### D2 · Airline quarterly results

- Added [eight quarters for four issuers](ISSUER-QUARTERS.md) at /airline-quarters/ with search, sitemap, directory and profile links. Archived 37 SEC filing references including one exhibit correction. Preserved comparative values and accession history. Checked all four September 2026 unit revenue and cost pairs against reported operating statistics.
- Used 24 quarterly filings and eight directly reported fourth quarters from earnings releases. Checked all eight releases against SEC submission records and annual less nine-month totals. Four Q4 rows differ from subtraction. Thirteen rows overall have at least one difference of one million dollars or one million ASM. Filing notes expose each difference. Tested conflicting comparatives, missing capacity, wrong periods and wrong issuer.
- Passed 101-page build, targeted strict TypeScript, 21 Node suites, 390 simulated airport renders, 37 Python tests, facts, eight deep profiles and diff checks. Airport and airline repetition stayed at 9% and 7%. One existing news item remains under 250 unique words. No publication or news edits. M7 remains open.

#### D3 · Financial and operating results

- Paired 32 issuer quarters with domestic flight results for AA, DL, UA and WN using dated company mappings. [Evidence and reproduction steps](ISSUER-QUARTERS.md) cover the operating-carrier scope, revised reports and worked American example. All-flight and completed-flight rates moved in opposite directions for American in Q3 2026 versus Q3 2025.
- Checked all 672 numeric fields in 96 carrier-months against Table 7A in 24 DOT reports. Matched individual carrier rows in Table 7 and all 192 overlapping counts in the existing BTS snapshot. Added scripts/check_operator_reports.py and rejection tests for wrong periods, network tables, duplicate rows and changed values. No route-level conclusions follow from these totals.
- Local checkpoint after D3. The 101-page build, 22 Node suites, 390 simulated airport renders, 39 Python tests, facts, eight deep profiles and diff checks passed. No broken links were detected. Airport and airline repetition stayed at 9% and 7%. One existing news item remains under 250 unique words. M7 meets the comparison criteria. M6 remains open for manufacturer gaps. Browser review remains outstanding across the site. No publishing or newsroom changes.

#### E0 · Local flight watchlist

- Built [the watchlist](WATCHLIST.md) with 30 airports, four airlines and directional airport pairs. Checked 60 DOT Table 5 observations, 112 overlapping rates from Tables 3 and 4, and 30 August departure counts and shares against the existing BTS extract. No route performance or service inferred.
- Replayed August and September through the compiled controls. Confirmed explicit review, separate directions, duplicate protection, corrections, missing and older snapshots, disabled storage, removal and reset. M8 stays open for browser and mobile review. Chrome was discovered but the desktop app could not attach its network policy to the preview.
- Passed 102-page build, targeted strict TypeScript, 23 Node suites, 390 simulated airport renders, 39 Python tests, facts, eight deep profiles and diff checks. No publication or news edits. Local checkpoint ba622e2 on checkpoint/phase1-e0-20261214.

#### E1 · Weekly review

- Added [a local weekly edition](WEEKLY.md) for December 7–13 using 21 source-checked TSA counts. Recompiled from both archived source tables and matched every value. Monday accounts for 99.7% of the weekly drop. The comparison with 52 weeks earlier shows fewer screenings on all seven days.
- Selected two existing newsroom links in a separate editorial file. Kept the daily tracker cut and news records intact. Local checkpoint 06bd552. No publication, scheduling or new story. Passed 103-page build, targeted strict TypeScript, 24 Node suites, 390 simulated airport renders, 39 Python tests, facts, eight deep profiles and diff checks.

#### E2 · Maintenance and validation

- [Maintenance handoff](MAINTENANCE.md) includes the isolated weekly refresh, synthetic correction and exact HTML rollback. The working source hashes stayed unchanged. Extended skip links and keyboard access. Added a visible company search label and announced result counts.
- Built 103 pages. Public newsroom search metadata matched all 45 local stories. Passed 25 Node suites, 390 simulated renders, 42 Python tests including concurrent release checks, facts, eight deep profiles and diff checks. The static audit covered 36 product pages. Nine external destinations were spot-checked. No deployment by this sprint.
- Browser navigation failed at network policy attachment. Actual mobile, performance, assistive technology and print checks remain open. The August BTS archive reset again with no bytes. M7 alone is accepted. M8 awaits browser review. Checkpoint E remains open. E2 follows the concurrent local release-preparation snapshot af41d42.

#### Production · December 14

- Peter authorized production publication. Deployed the tested static output of af41d42 to [FlightQuant](https://flightquant.com/). [Release record](PRODUCTION.md) includes the prior deployment ID and rollback instructions. All 45 article URLs, headlines and excerpts matched the public index. No public Git push or scheduling changes.
- Verified 112 production URLs after propagation. 109 matched the build exactly. Three matched after accounting for Cloudflare email protection. Browser attachment remains unavailable.
- Independently compared the 30 departure airports against DOT Table 5 from September 2025 through August 2026. All 360 monthly schedule counts and 360 rounded on-time percentages matched. In the January and February reports the text extraction joined Phoenix’s final column to the next page number, 24. The checks separate the page marker. These comparisons do not verify individual flights or delay tails.

#### Airport validation after E2 · Local only

- E2 checkpoint 240c17d preceded the separate production record 1cea29b. Rechecked the public watchlist, weekly review and on-time page. All returned HTTP 200. Watchlist and weekly main content matched locally. The new [monthly evidence panel](BTS.md#monthly-dot-cross-check) is local only.
- Compared every airport and flight month against Table 5, including the report dates and page transitions. Added 12 source links and checks on 4,551,564 departures. All 360 airport-months matched on volume and rounded punctuality. The panel withholds months without a report and rejects inconsistent overlaps. Cancellation and delay-tail checks still need the flight archives.
- Passed 103-page build, targeted strict TypeScript, 26 Node suites, 390 simulated renders, 42 Python tests, release checks, facts, eight deep profiles and diff checks. No change to acceptance count.

#### Focused sprint 1 · Operating carrier evidence

- Starting from a4d0806, [checked all operating carriers](BTS.md#operating-carrier-reconciliation) across 13 DOT reports. All 157 overlapping schedule, cancellation and diversion counts matched. One on-time count differed by one. The local ranking now discloses both Republic figures for September 2025 and retains the unclassified arrival in the denominator.
- Extended watchlist coverage from four to 12 current operators with individual links from the rankings. No edits to existing flight classifications or newsroom data. No deployment. The official TranStats host still reset the August ZIP request with zero bytes. A National Transportation Library record located for 2010 is outside the comparison window.
- Passed 103-page build, strict carrier and watchlist TypeScript checks, 27 Node suites, 390 simulated renders, 42 Python tests, release checks against the public 45-story index, facts, eight deep profiles and diff checks. No change to acceptance count. Only public origin is configured. No private push.

#### Focused sprint 2 · Review the disruption record before printing

- Starting from 475c1cb, added an editable worksheet review using the same text that goes to print. Category-only and currency-only receipts now retain the selection with an empty amount. Blank script-free pages include event writing lines and a travel decision line. No new legal claims, storage, network requests or changes to newsroom content.
- Passed the 103-page build, strict worksheet TypeScript, 27 Node suites, 390 simulated airport renders, 42 Python tests, release checks against the 45-story index, facts and eight deep profiles. The compiled worksheet simulation covers overnight dates, UTC, partial receipts, invalid amount focus, returning to edit, print events and reset.
- M5 stays open. Browser navigation still failed at desktop network policy attachment. Verify focus, wrapping and actual Letter and A4 pagination with scripts on and off, including a long receipt list. No deployment.

#### Focused sprint 3 · Aircraft customer orders

- Starting from 971f1f0, [reviewed four buyer announcements](AIRCRAFT.md#customer-order-checks--december-14) and rechecked March, June and July Airbus statements. Added gross order shares, balances and model scope. Catch a changed buyer, model or unit count before rendering the analysis. No change to monthly totals, existing newsroom files or production.
- M6 remains open. Buyer release dates cannot fill missing Airbus months. January, February, April and May remain unverified. September through November still rely on changing company feeds. Boeing coverage remains quarterly.
- Passed 103-page build, strict aircraft TypeScript, 27 Node suites, 390 simulated renders, 42 Python tests, release checks against the 45-story index, facts, eight deep profiles and diff checks.

#### Focused sprint 4 · Flight identity and route counts

- Starting from 8f39c6d, checked the 2025 and 2026 BTS directives and added [operation checks](ROUTE-CELLS.md#flight-identity-before-aggregation) before pooling. Flag repeated daily flight numbers on the same direction and reporting DOT ID, even across a schedule change. Hold code and ID conflicts in either direction. Rebuild previous route partitions from original ZIPs for schema 2.
- Verified synthetic same-day legs, opposing directions, time changes, cancellations, alias changes, tampered counts and a full annual replay. Passed 45 Python tests, 27 Node suites, 390 simulated renders, release and quality checks on the existing 103-page build, eight deep profiles and diff checks. Offline tooling only. No production or newsroom changes.
- M3 stays open. No original ZIPs were present in the archive cache. Reporting identities still require operator verification. No sample performance figures were published.

#### Focused sprint 5 · Operating airline evidence

- Starting from 9873b06, checked the indexed TranStats reporting profile and [14 airline identifiers](ROUTE-CELLS.md#checking-the-operating-airline). The audited route review now checks observed IDs, membership and monthly counts against the BTS lookup and DOT Table 7A. The offline explorer shows source links and the known Republic exception when covered.
- Replayed 157 carrier-months with reference IDs. The existing aggregate omits actual airline IDs. No additional primary flight archive surfaced in the DOT catalog and library search. M3 remains open for raw replay and passenger-facing verification.
- Passed 48 Python tests, 27 Node suites, 390 simulated renders, release and quality checks on the existing 103 pages, eight deep profiles and diff checks. No change to production or newsroom files.

#### Focused sprint 6 · Station freshness

- Starting from 49ffeca, added station status counts and a filter alongside airport search. Station labels and filtering share the same 90-minute editorial window. Timer, tab visibility and page restoration update the result without a page reload. Script-free pages retain the entire dated table.
- Replayed three [FAA](https://nasstatus.faa.gov/api/airport-status-information) and [NOAA](https://aviationweather.gov/data/api/) responses outside the site on December 14. FAA stamps at 19:12:21, 19:13:16 and 19:14:55 UTC carried the same five delay entries and six restrictions. All 15 station reports matched by station despite changed response order. These observations describe the rehearsal only. No replacement of deployed or local source snapshots.
- Reject conflicting FAA observation timestamps. Reject a station match found only in METAR remarks. A bad station preserves its last observation with a failure mark while other stations update. Tested partial failure and recovery, conflicting stamps, combined filters and expiry on resume.
- Passed 103-page build, targeted TypeScript, 49 Python tests, 27 Node suites, 390 simulated renders, isolated expired, failed and missing feed builds, release checks, facts, eight deep profiles and diff checks. No deployment or newsroom edits. M2 remains open for real browser verification.

#### Focused sprint 7 · Watchlist return behavior

- Starting from 467fc8a, [checked concurrent edits](WATCHLIST.md#return-visits-and-concurrent-edits). Reread before writing, serialize cooperating tabs when Web Locks are available and reject stale edits or clear confirmations. Removing temporary items after a failed save leaves the existing saved list intact. The unlocked fallback cannot guarantee simultaneous write ordering.
- Added a separately labelled prior calendar month comparison on up-to-date saves. Since-review changes continue to use only an actual saved baseline. Tested missing and corrected data, a calendar gap, year rollover, delayed storage events, lock denial and quota failures.
- Passed 103-page build, targeted TypeScript, 49 Python tests, 27 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks. M8 awaits real browser and mobile review. No deployment, data collection or newsroom edits.

#### Focused sprint 8 · TSA daily and weekly alignment

- Starting from eff49e5, [verified all 1,443 dates](TSA.md#december-14-daily-refresh) against four TSA tables and advanced the daily tracker and homepage through December 13. All 21 weekly observations match. Preserved the weekly edition and original source fingerprints.
- Checked calendar gaps, leap days, duplicate dates, revised counts, year boundaries and rollback after a failed second write. Passed the 103-page build, targeted TypeScript, 52 Python tests, 27 Node suites including 219 travel windows, 390 simulated renders, release checks, facts, eight deep profiles and diff checks.
- M4 remains open for browser review and measured repeat use. The December 18 through January 4 window has not begun. No eligible aggregate report was found. No analytics, newsroom edits or deployment.

#### Focused sprint 9 · Boeing order balances

- Starting from 862b15e, [reconciled Boeing’s five programs](BOEING.md#firm-orders-by-program) against three quarterly 10-Qs and three earnings releases. All 15 calculations reproduce program deliveries and all three sums match quarterly net orders. Delta’s 787 announcement supplies the buyer’s order, option and expected delivery context.
- No verified monthly Boeing series surfaced. The dashboard retains quarterly coverage and keeps missing Airbus months visible. No deployment or changes to newsroom files.
- Passed 103-page build, targeted TypeScript, 52 Python tests, 27 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks.

#### Focused sprint 10 · Historical Airbus adjustment

- Starting from a1f808c, [audited D0 and D1](AIRCRAFT.md#historical-adjustment-and-acceptance-review) and reproduced the 2022 two-aircraft reduction from dated issuer statements. The new worked example reconciles 98 December deliveries on both bases, four family totals and the annual backlog. It leaves 2026 figures unchanged.
- M6 stays open for current monthly evidence, durable links and reuse review. Passed 103-page build, targeted TypeScript, 52 Python tests, 27 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks. No deployment or newsroom changes. Only the public origin is configured. No private push.

#### Focused sprint 11 · Acceptance and newsroom audit

- Starting from fee48bd, [audited all eight outcomes](MAINTENANCE.md#phase-1-acceptance-audit--december-14). Isolated production reference and candidate builds each produced 103 pages. The 45-story public index matched. All 45 article bodies, structured story records and 49 local image assets matched between builds. Added a reusable comparison and regression test.
- The isolated candidate passed 27 Node suites, 390 simulated renders, 52 Python tests, release checks, facts and eight deep profiles. The additional newsroom suite passed separately. The source newsroom hash is unchanged. No deployment, private push or newsroom edits.
- Chrome still failed network policy attachment. The preview was stopped. M7 alone is accepted. Browser and reader review, source gaps and real repeat use remain separate requirements.

#### Focused sprint 12 · Unanswered US refund offers

- Starting from 4d2f222, [checked refund timing](DISRUPTION-AUDIT.md#us-refund-clock-review) against DOT and 14 CFR Part 260. Separated an unanswered flight offer from an unanswered substitute payment and a pending decision. Show the triggering event and payment deadlines for supported direct airline cases. Reopened six carrier plans and the DOT meal and hotel delay tables.
- Passed 103-page build, targeted TypeScript, 52 Python tests, 28 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks. The production-reference comparison matched 45 articles and 49 images. No deployment or newsroom edits. M5 still requires traveler and real browser review.

#### Focused sprint 13 · EU and UK cancellation timing

- Starting from 0fbd5c4, [checked cancellation notice](DISRUPTION-AUDIT.md#cancellation-notice-review) and compared both times on a single rerouting offer. Tests cover inclusive departure limits, strict arrival limits, incomplete evidence, no offer and switching notice periods. No payment estimate for cancellations.
- Passed targeted TypeScript, 103-page build, 52 Python tests, 28 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks. Matched 45 newsroom articles and 49 images against the production reference. No deployment. M5 still needs browser, print and traveler review.

#### Focused sprint 14 · Airport source navigation

- Starting from a2a7838, [rechecked 360 airport-month entries](BTS.md#airport-source-links) in 12 DOT reports. Linked monthly labels to the relevant PDF pages in all 30 directory tables and 15 airport profiles. Added 15 verified NWS station histories and a BTS overview covering operating and marketing carriers. TranStats access and real browser checks remain open.
- Passed 540 rendered report link checks, targeted TypeScript, 103-page build, 52 Python tests, 28 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks. The production comparison matched 45 articles and 49 images. No deployment or newsroom changes. M1 and M2 remain open.

#### Focused sprint 15 · Scheduled departure checks

- Starting from 5e3ffcd, [reviewed DOT Table 4](ROUTE-CELLS.md#scheduled-departure-checks) across 13 months. All 390 monthly airport rates agree with Table 5. All 336 overlapping local rates match. Captured 7,020 band percentages for comparison with future raw runs. The 23:00 through 05:59 band crosses midnight and has no separate hour counts.
- Route schema 3 carries on-time gate departures. Archive review checks those counts against the airport extract and evaluates available bands. The offline review flags empty bands and missing times. M3 stays open. No original archives were present and no directional performance was published.
- Passed 56 Python tests, 28 Node suites, 390 simulated renders, targeted TypeScript, 103-page build, release checks, facts, eight deep profiles and diff checks. Matched 45 articles and 49 images. No deployment, newsroom changes or private push. Only the public origin is configured.

#### Focused sprint 16 · Watchlist history and annual comparisons

- Starting from 23450f5, [checked September and expanded the history](WATCHLIST.md#thirteen-flight-months) to 390 airport-months and 156 current operator-months. Added monthly rates, counts, source links and exact prior-year comparisons. Verified the two original months against Table 5 and retained all 1,824 possible review signatures. The annual airport comparison remains on its original period.
- Passed 56 Python tests, 28 Node suites, 390 simulated renders, targeted TypeScript, 103-page build, release checks, facts, eight deep profiles and diff checks. Matched 45 articles and 49 images. M8 awaits real browser review. No deployment, newsroom changes or private push.

#### Focused sprint 17 · Airbus delivery evidence

- Starting from 4978ed2, [checked six dated Airbus statements](AIRCRAFT.md#individual-airbus-statements--december-14). Added April from the embedded May 7 statement and checked Air Canada’s first A321XLR handover separately. Added individual July through November links alongside the earlier sources. The web reader could read embedded and archived posts but could not open X directly.
- Coverage reaches eight of eleven months. Q2 leaves a calculated May balance of 379 gross orders and 81 deliveries. January, February and May remain unverified. M6 awaits individual evidence, direct access and reuse review.
- Passed targeted TypeScript, 103-page build, 56 Python tests, 28 Node suites, 390 simulated renders, release checks, facts, eight deep profiles and diff checks. Matched 45 articles and 49 images. No deployment, newsroom changes or private push.

#### Focused sprint 18 · Isolated acceptance retest

- Starting from ef30977, [rebuilt an isolated candidate](MAINTENANCE.md#isolated-retest-of-ef30977). The public index and 45 article, structured data and 49 image comparisons passed. Reproduced 1,443 daily TSA counts, the weekly correction and rollback and three airport failure builds. Documented the two separate source folders.
- The [return report](TSA.md#holiday-return-visits) now rejects future and incomplete holiday periods. The 2026 window has yet to begin. Passed 57 Python tests, 28 Node suites, 390 simulated renders, the 103-page build, release and fact checks and eight deep profiles. No deployment, data collection or newsroom changes.
- M7 alone is accepted. Chrome still fails at network policy attachment. The September BTS request reset and the cache contains no ZIPs. Manufacturer statements, reuse and traveler checks remain unresolved.

#### Focused sprint 19 · Flight archive provenance

- Starting from 4d3dd88, checked the federal catalog link and project history. No additional primary flight archives or individually attributable January, February or May Airbus statements surfaced. [Archive staging and route review](BTS.md#archive-receipt-checks) now reject impossible receipt dates, report missing receipts and check for mid-run cache changes.
- Passed 59 Python tests, four script-free examples, 60 simulated route views and diff checks. No reader pages, flight data, deployment or newsroom changes. M1 and M3 still need the original downloads. M6 still needs the individual statements and reuse checks.

**Parallel Phase 1 work** · Resume acceptance with original BTS ZIPs and retrieval receipts, newly available manufacturer evidence, an updated browser connection or eligible traveler observations. Preserve the existing publication boundary.

#### P2.00 · Competitive research · December 15, 2026

- [Compared nine products](COMPETITION.md) using first-party documentation. Retained the 14-sprint first release sequence and added 22 follow-on sprints with evidence requirements and explicit fallback work.
- The independent comparison reproduced 435 pairs. Twelve had opposite pooled and monthly leaders. Confirmed the September 2025 Republic discrepancy against DOT Table 7A and documented the next comparison test. No production, tracking or newsroom changes.

#### P2.01 · Airport consistency · December 15, 2026

- From 9592e09, added a monthly leader and full-window tally to the existing departure comparison. Each eligible month has one vote. A selected month highlights its row while the tally covers the full window. Missing references, incomplete or unclassified counts produce N/A. Compare two-decimal BTS shares. DOT Table 5 independently checks only the first decimal using the same reporting system.
- September 2025 through August 2026 illustrates the distinction. ORD led MDW 70.97% to 69.55% across all scheduled departures. MDW had the higher share in seven months. This describes past airport-wide schedules and cannot predict an itinerary.
- Local builds passed with 119 pages in the shared tree and 103 in the isolated product checkpoint. Checked 435 pairs in both directions, 360 DOT rows, 390 interactive and 390 static cases. Headless Chromium checked 320, 390, 768 and 1280 px with and without scripts, plus presets, keyboard swap, month reload and duplicate airports. M1 remains open. No deployment, push or newsroom edits.

#### P2.02 · Operating airline comparison · December 15, 2026

- From 6f479c1, added a shareable comparison at /on-time/#operators. Pool only common flight months from September 2025 through August 2026. Hawaiian contributes four months and Spirit nine against a full-year operator. Keep the 13-month watchlist separate. The static example compares American with Delta.
- Reconciled the 157 carrier-month overlaps with existing [Table 7A transcriptions](BTS.md). Rechecked [Republic in September](https://www.transportation.gov/sites/dot.gov/files/2025-12/November%202025%20ATCR.pdf#page=33). DOT recorded 23,186 on time. The extract recorded 23,185 plus one unclassified arrival. The on-time share among completions could be 83.26% or 83.27%. Preserve both sources and suppress leads that could disappear. No new rankings or inferred codeshares.
- The isolated 103-page product build, targeted type check, 91 pairs, 952 operator-pair months, carrier reconciliation, airport regressions and 36-page static audit passed. Local Chromium checked 320, 390, 768 and 1280 px, keyboard swap, duplicate selections, unavailable months, URL restoration and script-free rendering. No physical device or traveler study. Original flight evidence remains open. No deployment, push or newsroom changes.

#### P2.02 follow-up · When the denominator changes the result

- Independently checked scheduled, on-time, cancelled and diverted counts for all 157 carrier months against the previously retrieved DOT Table 7A reports. All 628 transcribed fields matched. The BTS extract still has the single unresolved YX arrival above. An operator missing from the selected period is excluded from that month, never assigned a zero.
- [American versus Allegiant](/on-time/?operator=AA&against=G4&period=all#operators) changes from 74.73% versus 73.87% on completions to 72.87% versus 73.12% on schedules. Three of 66 pairs sharing all 12 months changed leaders. Show both leads only when supported even under the most unfavorable assignment of unclassified arrivals. Distinguish the printed DOT count from classified arrivals in the extract.
- Starting from d5fc651, passed the 103-page isolated build, 31 Node suites, airport pilot, strict comparison type check, 59 Python tests, facts and eight deep profiles. The compiled controls ran through 2,086 eligible views with swaps, shared links, unknown timing and invalid selections. Chrome attachment failed on the desktop network policy for this follow-up. Recheck the new explanation and timing row visually. No deployment, push or newsroom edits.

#### P2.03 · Seasonal airport comparisons · December 15, 2026

- From c3e6736, added a diverging bar for each month inside the airport table. The first airport leads to the left and the second to the right. Each row gives the gap in percentage points, both on-time counts and scheduled totals. Choose a month to change the comparison and share link. Choose it again to return to the full window. Unverified gaps show N/A. Both shares come from the BTS extract, rounded to two decimals before subtraction.
- From September 2025 through August 2026, MDW led in seven months while ORD led overall. DFW led DAL in eight months and across all schedules. This one-year view cannot establish a recurring seasonal pattern.
- Passed 32 Node suites on the isolated 103-page checkpoint, strict departure helper type checking, 360 DOT departure checks and 10,440 directional monthly gap and count comparisons. Inspected Chromium at 320, 390, 768 and 1280 px with and without scripts. Tested emulated touch, keyboard, share restoration and swaps. Rechecked the American and Allegiant reversal. No physical phone or participant results, deployment, push or newsroom changes.

#### P2.03 follow-up · Reading the margins

- Added the full-period gap and each airport’s widest monthly lead. When several months tie for the widest lead, show the earliest. Withhold the explanation for incomplete comparisons. ORD led by 1.42 percentage points overall. MDW’s widest lead was 11.90 points in January 2026 and ORD’s was 11.43 in July. EWR led JFK by 2.87 points overall and in more months.
- Checked all 360 airport-month scheduled counts and rounded shares against DOT Table 5. The two-decimal differences use BTS counts. The isolated 103-page build, 32 Node suites, pilot, 59 Python tests, strict departure type check, facts and eight deep profiles passed. Synthetic ties and sweeps are tests only. Browser attachment failed for this copy update. Visual recheck and five-traveler study remain open. No push, deployment or newsroom edits.

#### P2.04 · Margins and domestic reliability · December 15, 2026

- From dc1863a, added a script-free comparison at /airline-quarters/#quarter-comparison. All 32 issuer and quarter combinations link to financial and domestic operator evidence. Sixteen have the same quarter a year earlier. The comparison withholds unmatched rows and omits changes without a prior match. Existing release checks still reject malformed source editions.
- Rechecked [Southwest’s Q3 filing](https://www.sec.gov/Archives/edgar/data/92380/000009238026000107/luv-20260930.htm) and DOT Table 7A for [July](https://www.transportation.gov/sites/dot.gov/files/2026-10/September%202026%20ATCR%20revised%2010-15-2026.pdf#page=29), [August](https://www.transportation.gov/sites/dot.gov/files/2026-10/October%202026%20ATCR%20revised%2010-22-2026.pdf#page=29) and [September](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=33). Operating income of $379 million on $8,422 million revenue gives 4.50% margin. 245,689 on-time arrivals across 351,966 scheduled domestic flights give 69.80%. Scope differs. These observations cannot establish causation.
- Isolated 103-page build, strict helper type check, 33 Node suites and 59 Python tests passed. Checked Chromium at five widths from 320 to 1280 px with and without scripts, keyboard and emulated touch, plus the revised airport margin explanation. Physical devices and traveler study remain open. No deployment, push or newsroom changes.

#### P2.04 follow-up · When margins and punctuality moved apart

- Added an expandable comparison across Q4 2025 through Q3 2026. Operating margin and domestic on-time share moved in opposite directions in 10 of 16 matched year-over-year comparisons. Each quarter links to the corresponding airline cards. Exclude missing pairs and treat changes rounded to zero as flat. This is a descriptive count across four issuers.
- Rebuilt the issuer snapshot from the archived SEC inputs and reviewed December data with an exact match. Rechecked 96 operator months against archived DOT Table 7A extracts and 48 overlaps against BTS. Passed the isolated 103-page build, 34 Node suites, airport pilot, strict type check, 59 Python tests, facts and eight deep profiles. Verified static targets and simulated missing prior months and rounded changes. The desktop network policy blocked browser attachment for the new disclosure. Recheck its layout and link navigation. No publication or newsroom edits.

#### P2.05 · Saved airport comparisons · December 15, 2026

- From 75b6cc7, added explicit browser-local saves on /on-time/ and a separate list on /watchlist/. Save ordered airport codes and exact flight dates. Expired comparisons remain labeled and removable. The original watchlist and review dates have independent storage. See [storage and testing](WATCHLIST.md#saved-departure-comparisons--p205).
- The isolated 103-page build, 35 Node suites, 59 Python tests, strict helper checks and 11,310 selection round trips passed. Two Chromium tabs at 320 px tested concurrent saves, expiry, blocked storage, cancellation of stale confirmations, removal, clear and preservation of the original watchlist. Verified the previous industry trends disclosure and link on a narrow viewport. Simultaneous edits can race without Web Locks. No physical device or return-visit evidence. No deployment, push or newsroom changes.

#### P2.05 follow-up · Reopening expired comparisons

- Keep the original dates visible and offer a separate link labeled with the current 12 months only if both airports remain covered. This leaves the saved entry untouched. Re-read the list after write failures so a full storage quota does not prevent removal. Cancel pending deletion and restore focus after a cross-tab change.
- Passed 36 Node suites, airport pilot, 59 Python tests, facts, deep profiles and duplicate checks. Rebuilt 103 pages after merging the pinned share links and reran the comparison, watchlist, static audit and strict helper checks. Tested compiled controls with simulated tabs, expired periods, failed writes, blocked reads and stale confirmations. Updated the two-tab browser test. The desktop network policy blocked the final visual check of the new link. Physical-device and real return visits remain open. No deployment, push or newsroom edits.

#### P2.06 · Changes since a saved comparison · December 15, 2026

- From ed1ff19, added on-device notices to the airport comparison and watchlist. [Edition review](WATCHLIST.md#comparison-changes--p206) covers 360 airport-months from September 2025 through August 2026. New saves reference the reviewed edition. Older saves require an explicit starting point. Only one verified edition exists. Actual historical changes remain unavailable until a verified refresh.
- The isolated 103-page build, 37 Node suites, 59 Python tests and strict helper checks passed. Tested synthetic corrections, window shifts, unchanged values, rollback and unavailable history. Two Chromium tabs tested explicit review, preserving the baseline on open, stale-page protection and mobile-width controls. No production changes, push or newsroom edits.
- The first six planned sprints are complete locally. The traveler study and real return visits remain unmeasured.

#### P2.06 follow-up · Revisions inside a moving window

- Compare shared months by airport and flight month. An expandable record gives earlier and revised counts even if offsetting corrections leave annual totals unchanged. List months entering and leaving a rolling year separately. The single reviewed edition supports no actual change claim.
- Added a read-only release comparison and checked the 360 airport-month references against Table 5 pages, published departure shares and scheduled counts. The 103-page build, 38 Node suites, pilot, 59 Python tests, facts, deep profiles and duplicate checks passed. Rebuilt after integrating the Web Crypto change and reran seven targeted suites and strict type checks. Simulated tabs preserved the baseline until an explicit review. Desktop browser attachment remained blocked by the network policy for the new disclosure. Physical devices and return visits remain open. No publication or newsroom edits.

#### P2.07 · Route evidence review · December 16, 2026

- From 025ca78, [staged the 13 original monthly BTS ZIPs](p207-archive-review.json) for September 2025 through September 2026. All connections reset, including a separate September 2026 check. No original ZIPs or receipts were present in the prior staging directory. Zero months validated. The empty missing-receipts list covers only validated months.
- P2.07 and P2.08 remain blocked. No six-direction review or rankings. Resume with verified original files and retrieval receipts. No changes to the site, newsroom or published data.

#### P2.19 · Airport clock · December 16, 2026

- Built locally at `/on-time/#airport-clock` with links from 15 airport profiles. All 390 airport-months are included across 30 airports from September 2025 through September 2026. Readers can share a month, inspect the accessible table and follow a link to the correct DOT panel.
- Checked all 7,020 bands and 390 daily percentages against [Table 4 extracts](ROUTE-CELLS.md#scheduled-departure-checks). Flagged 23 printed zeroes. Band counts are unavailable. No pooling, flight recommendations or operator claims.
- The 103-page build, 39 Node suites and 59 Python tests passed. Chromium checked 320, 390, 768 and 1280 px, keyboard selection, touch, reload, invalid links and the script-free example. No deployment or newsroom changes.

#### P2.19 follow-up · Same departure band across 13 months

- The expandable history shows a selected scheduled local time beside each month’s published all-day rate. Share the airport, month and band together. Each monthly link opens the relevant DOT panel. The script-free example covers the 06:00 hour at ORD. Keep 23:00–05:59 combined and show a warning for published zeroes.
- Rechecked all 26 panels from the original reports through the web reader. All 7,410 printed values matched. Added the 26 Dulles and Tampa all-day rates from Table 5, bringing automated reconciliation to 390 rows. August BTS ZIP retry returned zero bytes. P2.07–08 remain blocked.
- Passed 103-page isolated build, 40 Node suites, pilot, 60 Python tests, strict clock type check, facts, deep profiles and duplicate checks. Simulated compiled controls verified all 7,020 band cells and source targets. Updated browser test, but desktop policy blocked browser attachment for the new history. No push, deployment or newsroom changes.

#### P2.23 · Airport event history · December 17, 2026

- Replayed all seven [archived FAA reports](faa-samples/) from December 14, 15:40:10–15:46:08 UTC. Six adjacent comparisons qualified, none excluded. Eleven exact listings persisted. The Miami ground stop appeared in the final update, retrieved at 15:46:22 UTC. Its actual start and duration are unknown.
- The board and airport profiles separate first retrieval, FAA update, FlightQuant freshness cutoff and listed end. The recorder carries a failed poll forward through duplicate updates. See [comparison rules](AIRPORTS.md#p223--faa-report-history).
- Passed the isolated 103-page build, strict helper type check, 40 Node suites and 61 Python tests. Isolated headless Chrome checked the board, MIA, ATL and LAX at 320, 390, 768 and 1280 px with keyboard, touch and JavaScript enabled and disabled. No feed scheduling, deployment or newsroom changes.

#### P2.23 follow-up · A second FAA collection sequence

- Retained two [original FAA updates](faa-samples/) from December 17 at 09:41:41 and 09:42:35 UTC, retrieved at 09:42:06 and 09:42:41. Both reported the same seven listings. Nine observations now form two sequences with seven eligible comparisons. The December 14–17 gap supports no claim that a program ended.
- Added a collection timeline with baseline and interruption labels. The recorder now preserves each newly accepted XML file before updating the index. Replayed all nine hashes and records. The board and 15 profiles rendered the gap and the 09:47:35 UTC cutoff. The isolated 103-page build, 40 Node suites, pilot, 62 Python tests, strict history type check, facts, deep profiles and duplicate checks passed. Browser attachment failed on the desktop network policy for the new timeline. No scheduled collection, deployment, push or newsroom changes.

#### P2.24 · Disruption board · December 17, 2026

- Grouped the saved FAA report by airport and scope. The isolated product snapshot from December 14 at 17:57:03 UTC had six delays, six notices and no ground stops or airport closures. All 12 listings are counted. Links target the first entry for each airport in each group. Counts refer to entries, never affected flights.
- Added a visible freshness cutoff. The age timer now wakes at the earliest report cutoff and checks again on focus and resume. The archive has nine reports across two short sequences. No sustained cadence, live label or scheduled refresh.
- Passed a 103-page isolated build, 40 Node suites, 62 Python tests and six isolated status builds including failure and recovery. Chrome checked the board and archive at 320, 390, 768 and 1280 px with and without JavaScript. Checked the last millisecond before expiry and the cutoff, plus a simulated return to the weather filters. See the [offline rehearsal](AIRPORTS.md#p224--disruption-board). No deployment, push or newsroom data changes.

#### P2.24 follow-up · FAA listings alongside station weather

- The 15-hub weather table links to every matching FAA row. Combine airport search, listing scope and weather age. Preserve simultaneous programs, distinguish missing coverage from a report with no listings, and label retained data after a failed refresh.
- The [network rehearsal](AIRPORTS.md#isolated-network-rehearsal) retrieved both sources, simulated timeouts, preserved prior timestamps and recovered. The second responses repeated all 16 source times. This checks recovery only. No refreshed values entered the product snapshot.
- Passed 41 Node suites, pilot, 62 Python tests, strict helper checks, facts, deep profiles and duplicate checks. The final 103-page rebuild passed the hub, filter, expiry and 36-page static checks. The combined filter still needs a visual browser check. No publishing, push, scheduling or newsroom edits.

#### P2.25 · Traveler next steps · December 17, 2026

- Added flight help to 17 FAA listing rows across the board and 15 profiles. All 16 pages also provide a direct link independent of listing availability. Six airline destinations, two DOT resources and two calculator anchors passed link checks. See [source limits](AIRPORTS.md#p225--traveler-next-steps).
- Ordinary printing leaves the worksheet blank and hides the trip check. The dedicated print action includes worksheet entries only. Verified Chrome PDF text with a domestic cancellation booked through an agent and a connecting trip. The existing rights checker retains its December 14 review cutoff.
- The 103-page isolated build, 42 Node suites and 62 Python tests passed. Headless Chrome checked the help panel at 320, 390, 768 and 1280 px and the print flow with and without JavaScript. No booking data submitted, deployment, push or newsroom changes.

- Follow-up checks covered nine service plans, the direct CAA destinations, a direct purchase and separate tickets. Chrome verified the combined hub filter at four widths and PDF privacy. United still requires an interactive check. See [verification](AIRPORTS.md#airline-plans-and-print-checks--december-17).

#### P2.26 · Airport map · December 17, 2026

- Built a map at `/airports/#weather` with 15 FAA airport reference points matched to NOAA stations, none excluded. See [geometry and reuse review](AIRPORTS.md#p226--airport-map). FAA listings and weather retain their own source times. Filters control the table and map together. Each marker reaches the matching row without JavaScript.
- Reproduced the geometry byte for byte. Passed a 103-page isolated build, 43 Node suites, 62 Python tests and six isolated status builds with missing coverage, interrupted feeds and recovery. Chrome checked 15 keyboard targets, touch, 25 filter combinations, time and notice parity, script-free navigation and label spacing at 320, 390, 768 and 1280 px. No claim of live conditions, route coverage or flight status. No push, deployment or newsroom changes.

- [Cross-checked all 15 airport positions](AIRPORTS.md#airport-reference-point-cross-check) against the FAA reference coordinates served by NOAA. Added focus selection, profile links, and a message when filters exclude all hubs. The combined build passed 43 Node suites, 63 Python tests and Chrome checks at five widths from 320 to 1280 px. No user behavior was measured.

#### P2.31 · Airline dashboard · December 18, 2026

- Built `/airline-quarters/#dashboard` for American, Delta, United and Southwest. Compare the 12 months ending September 2025 and September 2026. All 32 issuer quarters and 96 domestic operator months qualified. Regional partners stay outside the named operators’ totals. The charts do not attribute financial effects to flight delays.
- [Rechecked the annual statements](ISSUER-QUARTERS.md#p231--twelve-month-dashboard), Southwest amendment and all 672 published fields in 24 DOT reports. Five of 16 calendar 2025 sums differed by one million in the printed units. Preserved original figures and displayed discrepancies.
- Passed 103-page isolated build, 44 Node suites, 63 Python tests and strict dashboard helper type check. Isolated Chrome verified all four selections, keyboard and touch, script-free tables and layouts at 320, 390, 768 and 1280 px. No push, deployment or newsroom edits.

- Added rolling revenue per seat mile, margin and [32 filing checks](ISSUER-QUARTERS.md#rolling-reconciliation--december-18-2026). All 20 original cumulative filings matched the reviewed inputs. Each airline links to its 24 monthly DOT tables. The combined dashboard passed 45 Node suites, 63 Python tests and keyboard checks including reopening the same airline.

#### P2.35 · Refresh resilience · December 19, 2026

- [Archived and restored](REFRESH.md) 223 files including 103 HTML pages, data and static assets. Independent comparisons matched every byte. Both TSA source hashes changed. Held both downloads and confirmed all 21 weekly counts. A synthetic correction touched only the isolated weekly input and page.
- Verified interrupted capture, competing writers, stale retries, changed checksums, duplicate dates, missing days and missing pages. Passed 70 Python tests, 45 Node suites and the pilot. No browser changes or deployment. The local archive is temporary and the newsroom remains independent.
- Thirteen of 36 planned sprints complete locally. The independent fallback queue is finished. Flight archives still block route work. No user behavior was measured.

**Next action** · P2.11 aircraft reporting. Recheck missing Airbus source statements and Boeing reuse terms, reconcile supported months against quarterly disclosures and keep unsupported periods visible.

# Route evidence review

Use the [BTS archive cache](BTS.md) outside the site. From the FlightQuant root run the following command against a complete, verified archive window. Pick a new output directory for each run.

    python3 scripts/partition_routes.py /private/tmp/flightquant-a3-1214 /private/tmp/fq-routes-2026-09 --end 2026-09 --months 12

The command only reads local archives. It produces no public pages. Each input must pass the calendar, header, CRC and row checks used for the airport tracker. An available receipt must match the URL and file hash. A missing receipt leaves the retrieval time unknown. Preserve the manifest and original ZIPs together. Compare source hashes and national, carrier and origin totals with the reviewed archive run before considering any passenger-facing results. A fixture or a file without verified provenance cannot establish route coverage.

## What one row means

A JSON line describes a month, one scheduled direction, a reporting airline and a scheduled hour at the origin. Read the month from the filename. Preserve both airport IDs and the reporting DOT ID when joining across months. Treat a changed identity as a review item. Do not equate the marketing brand with the operator. This extract uses the reporting entity only. No codeshare or itinerary inference.

The [BTS field directory](https://transtats.bts.gov/DL_SelectFields.aspx?QO_fu146_anzr=b0-gvzr&gnoyr_VQ=FGJ) defines CRSDepTime, ArrDelay and ArrDel15. [Technical Directive 40](https://www.bts.gov/explore-topics-and-geography/modes/aviation/number-40-technical-directive-reporting-time) describes local clocks and midnight reporting. Group 2400 with hour 00 and keep the original service month. The manifest counts these cases separately. Missing scheduled times keep a null hour. Include those rows in all-hours totals and disclose their exclusion from timed comparisons. Never move a cancellation into the hour the aircraft eventually departed. Each schedule belongs to the hour reported for that operation. No reconstruction of earlier booking schedules.

## Scheduled departure checks

On December 14 we extracted [Table 4](departure-hours.csv) for 13 flight months from [September 2025](https://www.transportation.gov/sites/dot.gov/files/2025-12/November%202025%20ATCR.pdf#page=21) through [September 2026](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=21). Join the month to operatorReports.json for the exact issue URL and append the CSV page. Use the scheduled local departure header and both airport panels. The [report explanation](https://www.transportation.gov/sites/dot.gov/files/2026-10/October%202026%20ATCR%20revised%2010-22-2026.pdf#page=4) defines gate departures and the 15-minute threshold.

- All 390 monthly airport percentages agree with the corresponding Table 5 departure column. These tables share a reporting system. DOT includes IAD and TPA where the current FlightQuant selection has DAL and PDX. All 336 overlapping all-day percentages agree with our local counts to one decimal place.
- The 7,020 time-band percentages have no published band counts in Table 4. Never average those percentages to reconstruct a daily rate or a six-hour route window. The overnight column combines hour 23 and hours 00 through 05. Keep service dates unchanged. Other columns each cover one hour, 06 through 22.
- Run the existing review command with --audit. For each origin, pool the departure counts across all destinations and carriers. Use schedules as the denominator, retaining cancellations. Count noncancelled on-time gate departures even if the flight later diverted. Compare the pooled percentage to within half a tenth of a percentage point. A difference stops review. A missing hour leaves only the all-day comparison for that airport. An empty band with a printed zero remains unverified. Inspect departureEvidence for missing hours, empty bands and months without reference data.
- Regenerate partitions from original archives. The tests pin the CSV digest. Check revision dates, both page headers, the airport order and Table 5 totals before changing it. The original ZIPs remain unavailable. Hourly agreement with raw operations has yet to be tested.

### P2.19 airport clock review · December 16, 2026

Rechecked both panels in the first and last linked DOT reports (1,140 values). Direct PDF downloads returned HTTP 403. The full comparison used the existing local Table 4 text extracts for 13 months. All 7,410 values matched. The local Table 5 selection overlaps 364 rows. The earlier 390-row check above used the reports themselves. None of these comparisons verifies individual flights.

A second pass used the web reader to retrieve the two Table 4 panels in each original DOT issue. All 26 panels matched. To repeat, save each panel as YYYY-MM-PAGE.txt using the flight month and one-based PDF page. Preserve the month, header, airport order, 18 time labels and total row. Run `python3 -B scripts/check_clock_panels.py DIRECTORY`. The checker reads the exact columns in departure-hours.csv. The additional Table 5 departure percentages for IAD and TPA are in src/data/clockTotals.json. Match each flight month to operatorReports.json and its listed page, for example [Tampa](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=26) and [Dulles](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=27) in September 2026.

After building, run `node tests/clock-history.mjs` for the 13-month history and `node tests/airport-clock.mjs` to check the pinned CSV, published page references, all rendered data, 390 all-day totals and 23 printed zeroes. Run `node tests/profile-history.mjs` for profile links and `node tests/browser/airport-clock.cjs` with Playwright and Chromium available for interaction checks. Without JavaScript the page shows the latest ORD example and links to all monthly reports.

## Flight identity before aggregation

[Technical Directive 39 for 2025](https://www.bts.gov/sites/bts.dot.gov/files/2024-12/Technical%20Directive%20No%20%2039%20On-Time%202025.pdf) and [Directive 40 for 2026](https://www.bts.gov/explore-topics-and-geography/modes/aviation/number-40-technical-directive-reporting-time) distinguish a daily flight operation from a through itinerary. For example, a single flight number from DCA to ATL and onward to MIA contributes two nonstop legs. It contributes no DCA to MIA nonstop. These directives cover reporting involving codeshare partners. A reporting code alone cannot establish the ticket brand.

Route manifest schema 3 keeps the schema 2 flight identity check and adds onTimeDepartures per cell. It requires Flight_Number_Reporting_Airline and DepDel15. Regenerate older partitions from the original archives in a fresh directory. Within each verified month, compare service day, numeric flight number, origin airport ID, destination airport ID and reporting DOT ID. Leading zeroes do not create a second flight. The original departure hour, cancellation flag and diversion flag stay outside the key. A repeat stops the run for investigation, even if the records disagree. Never silently discard a row. Check the source lines and reporting definitions before resolving any collision. The numeric check and review hold are FlightQuant safeguards.

The run also holds a change in either direction of the code and DOT ID mapping across months. Airports share one mapping across departures and arrivals. Airline IDs use a separate mapping. Review legitimate changes before pooling. The manifest and directional review record uniqueOperations for each month. Verify this against the scheduled count. A match establishes internal consistency only. The aggregate files cannot recover the original keys or prove their own provenance.

## Checking the operating airline

The [BTS Reporting Carrier table profile](https://transtats.bts.gov/TableInfo.asp?QO_fu146_anzr=b0-gvzr&V0s1_b0yB=D&gnoyr_VQ=FGJ) defines this particular series around flights operated by the reporting carriers. The broader directive covers other filings too. The [marketing table field directory](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGK) distinguishes the operating airline, the originally scheduled codeshare partner and the marketing network. Use the airline ID lookup for DOT_ID_Operating_Airline to check each code against its certificate ID. Never append marketing rows to the reporting table.

On December 14 the indexed BTS table profile and field lookup supplied the definition and 14 code and ID pairs in scripts/route_operators.py. Direct page retrieval was unavailable. The labels use DOT consumer report names, including Republic Airways for Republic Airline. Reconfirm the lookup when reviewing new months or a code change. Review the [consumer report checks](BTS.md#operating-carrier-reconciliation) alongside this mapping.

With --audit, the reviewer first reconciles monthly route cells to the staged national and airline counts. It then checks IDs observed in those cells, monthly membership and four operator counts against Table 7A for covered months. A discrepancy stops review except for the documented single September 2025 Republic arrival, which remains visible. The offline explorer lists the operator directory and monthly evidence only when every month is covered. The review version includes this evidence so an old view cannot silently acquire a new mapping. An unreviewed month retains reporting codes only.

The local twelve-month aggregate replay checks 157 carrier-months against Table 7A using the reference IDs. The existing aggregate has no DOT ID field, so only raw archive replay can test the actual IDs. A match of monthly counts alone cannot validate a specific route, ticket, substitute or cancellation. Keep the sample private until the archive review passes.

## Reconciliation

- Scheduled = cancelled + diverted + completed. Count all scheduled services when computing cancellations.
- Completed = on time + late + unknown classification. A 15-minute delay is late. Show unknown counts alongside any on-time share. The current carrier hub denominator is all completions.
- Completed = timed + missing signed minutes. Count 60 minutes exactly in the long-delay tail. Use timed completions for that rate. Preserve negative minutes. Never subtract local clock times across midnight or time zones.
- delayCounts holds sorted pairs of signed minutes and frequencies. Merge counts across months, then find the smallest minute reaching the desired cumulative share. Never average monthly percentiles. Empty distributions yield null.
- Check every carrier's arrival classifications and each origin's schedules and cancellations before writing the final folder. The output has no recommendation or significance test. Compare markets only after B1 and B2 checks.

Run python3 -m unittest discover -s tests from the project root. The route fixtures exercise a January to leap-February schedule change, opposite directions, a second carrier, cancellations, diversions, unknowns, early arrivals, midnight and invalid archives. Fixture results are synthetic.

## Directional market review

    python3 scripts/review_markets.py /private/tmp/fq-routes-2026-09

Read the JSON output locally. The six pilot directions cover ORD and LGA, SFO and LAX, and JFK and LAX. Each direction keeps its own monthly counts, carrier sample and scheduled hour groups. The report pools every input month. Use a twelve-month partition for an annual question. A null month means no matching records in the sample. It cannot establish that an airline offered no service. A recorded zero cancellation count requires observed schedules.

A carrier's network result includes every destination and hour in the input, including that market. It helps show how the overall figure differs from the selected route. Differences can reflect many factors. This comparison cannot isolate the effect of route mix or predict an individual flight. No sparse-cell ranking is produced. Before any public use, review the missing receipt list, verify the input hashes against official archives, check identity continuity and apply the B2 sample sensitivity tests.

The six-direction fixture in tests/test_market_review.py deliberately varies the direction, schedule coverage and arrival distribution. It also checks a modified file, duplicate cells and inconsistent national counts. Its constructed delays are test inputs only.

### Checking the source and comparing like directions

Use the printed staging run directory containing report.json and candidate.json for AUDIT_DIR. Use the directory containing manifest.json and the monthly JSONL files for PARTITION_DIR.

    python3 scripts/review_markets.py "$PARTITION_DIR" --audit "$AUDIT_DIR"

With no flag the inputs are labelled unverified. Use --fixture for synthetic partitions. Every mode returns publishable=false. An archive review requires a successful overlap check, a matching candidate hash and matching archive URLs, retrieval times, file hashes, headers and row counts. It reconciles national and carrier outcomes and checks schedules and cancellations at each retained origin. This checks consistency between artifacts. The provenance of the underlying downloads still needs independent review.

The report includes the partition manifest hash, DOT identities and each reporting carrier's monthly directional results. Missing months stay null. The [BTS field directory](https://www.transtats.bts.gov/DL_SelectFields.aspx?QO_fu146_anzr=b0-gvzr&gnoyr_VQ=FGJ) defines local scheduled departures and the 15-minute arrival indicator. A signed delay of exactly 60 minutes enters FlightQuant's long-delay count.

For each pair of reporting carriers, mixChecks keeps only shared direction-months with completed arrivals and no unknown classifications for either carrier. It requires two or more shared directions. For each carrier it pools the retained months within a direction, then compares two calculations using the same records.

- pooledPct divides all on-time completions by all completions in the shared sample.
- equalDirectionPct averages the direction percentages with one vote per direction. Each direction can have a different set of shared months. Within a direction, carrier-specific schedules and monthly weights still differ.

This diagnostic shows how weighting can change a comparison. It does not adjust for departure time, weather or other differences. Small samples remain review-only.

### Synthetic annual demonstration

The independent replay in tests/test_direction_audit.py builds 12 synthetic archives and processes 2,400 schedules. X1 and X2 are test labels. All schedules in this example complete.

| Test label | Outbound on time | Return on time | Pooled | Equal direction weights |
|---|---:|---:|---:|---:|
| X1 | 864 / 1,080 | 36 / 120 | 75% | 55% |
| X2 | 108 / 120 | 432 / 1,080 | 45% | 65% |

X2 is ten percentage points ahead in each direction. X1 has the higher pooled rate because 90% of its flights are outbound, the direction with higher punctuality for both. The numbers illustrate the arithmetic only. Run python3 -m unittest discover -s tests -p 'test_direction_audit.py' to reproduce the example and check the rejection cases.

## B2 shared-month comparisons

Run `python3 scripts/review_markets.py "$PARTITION_DIR" --audit "$AUDIT_DIR"` for reconciled input. Replace the audit argument and its directory with `--fixture` for fabricated data. All reports remain internal. The B1 `markets` section contains unrestricted audit rates, including small samples. Use `pairedReview` to test the [reader rule](/methodology/#route-comparisons).

- Require 12 consecutive monthly partitions. Keep each direction separate. Compare reporting airlines all day or within one local departure window. Compare windows within one reporting airline. The prototype uses six-hour bands starting at 00, 06, 12 and 18 local time. `excludedFromWindows` accounts for missing hours. Reporting identity alone cannot establish the operating airline.
- Within each pair, retain both annual counts and the months actually observed. Pool only months where both options have schedules. No overlap leaves matched counts null. Each side needs 100 scheduled flights across at least three shared months. Different pairs can cover different seasons. Do not rank across pairs.
- Cancellations use scheduled flights. For each arrival metric additionally require 100 relevant observations per option, at least three months with observations on both sides and no missing values for that metric. A missing 15-minute classification affects punctuality. Missing delay minutes affect the 60-minute tail. Cancellations and diversions leave both arrival denominators.
- Failed checks retain counts and reasons with no comparison rates. If missing outcomes alone block a rate, reviewers get conservative percentage bounds under extreme assignments. These are not confidence intervals. Eligible differences are first option minus second, in percentage points. For each omitted month we recompute the gap as a diagnostic only. `sensitiveMonths` records a reversal or change to or from a tie. No winner or connection prediction is generated.

### Synthetic sensitivity

Run `python3 -m unittest discover -s tests -p 'test_route_overlap.py'`. Seven invented pairs exercise schedule eligibility. Each side has the same schedule within a pair. The table counts pairs passing before arrival checks.

| Minimum schedules per option | 1 shared month | 3 shared months | 6 shared months |
|---|---:|---:|---:|
| 50 | 7 | 5 | 2 |
| 100 | 4 | 3 | 2 |
| 200 | 1 | 1 | 1 |

A separate test puts 98 of 100 departures in one month and one in each of two others. Both options qualify. The first is on time on 98 of 100 flights and the second on 90. Omitting the busiest month leaves zero of two and two of two respectively. The sign flips. The minimum cannot guarantee stability. Shared months also leave differences in monthly volume and weekday mix. These tests demonstrate behavior only. Measure actual coverage and sensitivity on reconciled BTS records before releasing comparisons.

### How monthly weighting affects a comparison

For each eligible measure, `equalMonthPoints` averages the monthly percentage-point gaps across the shared months. If either option has a zero denominator in any shared month, this diagnostic and `sensitiveWeights` are null. Otherwise `sensitiveWeights` flags a reversal or change to or from a tie relative to the pooled difference. The pooled rate still uses the original denominators. A missing diagnostic cannot establish stability.

The local /methodology/#route-examples section uses four fictional examples. The weighting example gives A 100 on-time flights in 120 and B 79 in 120. A leads by 17.5 points overall even though its on-time share is lower in each month. The monthly differences are −5, −10 and −10 points. Weighting each month equally puts A 8.3 points behind. For a flagged comparison, show the sensitivity alongside the counts without recommending a winner.

Regenerate the fictional examples from the same Python rule as the internal review. Never substitute actual flight records in this illustration.

    python3 scripts/route_examples.py > src/examples/route-evidence.json
    python3 -m unittest discover -s tests -p 'test_route_examples.py'
    npm run build
    node tests/route-examples.mjs

## B3 offline explorer

Generate a new HTML file outside the repository. Open it locally. The first command makes a fictional exercise. The second requires a completed archive audit, matching monthly partitions and retrieval receipts. Both outputs are for internal review only.

    python3 scripts/route_pilot.py /private/tmp/fq-example.html
    python3 scripts/route_pilot.py /private/tmp/fq-review.html --partitions "$PARTITION_DIR" --audit "$AUDIT_DIR"

Select a direction and compare time windows within a reporting carrier or reporting carriers within a window. Add pairs from different directions to the shortlist. Print uses that list when populated. Share view copies the fragment for use with the same local file, without the local file path. A changed report invalidates old indexes. With scripts off the directory links to all paired tables.

For review, ask a reader to explain why an option can have both higher punctuality among completed flights and more cancellations per schedule. Check that they can spot a two-month sample with withheld rates. Verify 320px, keyboard, clipboard and print preview before release. Check the observed DOT IDs against the operator directory and inspect the linked reports.

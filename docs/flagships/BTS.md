# BTS monthly archive review

Run from the FlightQuant root with Python 3.11 or newer. [TranStats](https://transtats.bts.gov/DL_SelectFields.aspx?QO_fu146_anzr=b0-gvzr&gnoyr_VQ=FGJ) lists the available reporting-carrier months. The [BTS reporting directive](https://www.bts.gov/explore-topics-and-geography/modes/aviation/number-40-technical-directive-reporting-time) describes scheduled operations. Keep this series separate from marketing-carrier records.

## Replay or advance

Use a fresh external folder to check for source revisions. Reusing the folder resumes an interrupted run with validated downloads. Local archives named YYYY_M.zip also work. A cache without a receipt has an unknown retrieval time.

    python3 scripts/stage_bts.py /private/tmp/flightquant-a3-1214 --end 2026-09 --fetch

Omit --end to replay exactly the existing extract months. Omit --fetch to work offline. For later refreshes, advance one release month at a time. The 13-month run needs twelve shared months with the existing extract. The legacy bts_ontime.py command writes the tracked extract directly. Use stage_bts.py for review.

## Archive receipt checks

The [federal BTS Flight Data catalog entry](https://catalog.data.gov/dataset/bts-flight-data) lists one resource pointing back to TranStats. On December 14 we found no alternative original archive there. Check the reporting carrier table and the exact flight month before accepting a file. A copy of the aggregated site data cannot reconstruct daily schedules or local departure hours.

For a ZIP named 2026_9.zip the matching record is 2026_9.receipt.json. Preserve the retrieval record from the acquisition run. It holds the original BTS URL, SHA-256 digest and retrievedUTC written at download. Never substitute the time of a later copy. The timestamp must be a UTC instant with seconds, optional microseconds and Z or +00:00. FlightQuant flags timestamps inside or before the reported flight month and those after the current clock. It checks the archive hash again after aggregating a cached file.

An archive without a receipt can still be inspected locally. Check missingReceipts in report.json separately from overlap matches. The route audit requires matching retrieval evidence for every selected month and rechecks timestamps even on old manifests. Passing these checks establishes internal consistency. A receipt alone cannot establish that a third party supplied an authentic ZIP.

## Inspect the printed run folder

1. Check report.json for source URLs, UTC retrieval times, raw file and code hashes, row counts, field lists, dates, and errors. A reset is a failed request. A 403 stops the batch. Neither proves a release is missing. Incomplete runs retain available monthly comparisons and do not produce a candidate.
2. Review every revision, unclassified row, sampled airport membership change and gap between late minutes and reported cause minutes. Compare the overlap with the same baseline months. Full national schedules include origins outside the airport table. The airport done field counts measured departures, including flights that subsequently diverted. The carrier done field excludes cancelled and diverted flights.
3. Before release, review the candidate in an isolated site copy. Verify coverage, sample dates, new airport names, annual totals, Chicago counts and denominator labels. Keep the old worked example pinned to its original vintage. Recompute new test expectations from verified records. Run all flagship and evergreen tests. A successful stage only creates a review artifact.
4. Save the run folder and ZIPs outside temporary storage for an approved release. Confirm the baseline hash still matches src/data/ontime.json before promotion. Preserve previous.json for rollback. If reverting, first verify the deployed extract still matches the candidate hash so an intervening refresh is never replaced. Rebuild and recheck after any change. Publishing remains with the owner.

## December 14 rehearsal

The September 2025 through September 2026 run returned 13 connection resets. No official archives were retrieved, so no raw revision comparison was possible. The [attempt report](bts-attempt-2026-12-14.json) includes the hashes of the scripts used at that time. Later changes added partial-run revision reporting and further consistency checks.

The existing September 2025 through August 2026 extract reconciled carrier by carrier to 7,049,869 schedules, 133,211 cancellations, 20,673 diversions and 6,895,985 completions. Among completions, 5,327,772 arrived on time, 1,568,212 arrived late and one YX flight in September 2025 lacks a classification. The five cause fields sum to 114,475,145 minutes against 114,506,775 late-arrival minutes. Leave the difference unexplained pending raw review. ORD and MDW departure counts match the [Chicago example](AIRPORTS.md).

## Monthly DOT cross-check

The December 14 review compared 30 airports in each of 12 flight months from September 2025 through August 2026. See [the first report](https://www.transportation.gov/sites/dot.gov/files/2025-12/November%202025%20ATCR.pdf) and [the final report](https://www.transportation.gov/sites/dot.gov/files/2026-10/October%202026%20ATCR%20revised%2010-22-2026.pdf). The precise issue URLs for each month are in operatorReports.json. Match on flight month. Follow the individual page number in departureChecks.json. In Table 5, use the departure columns, second and fourth of the four measurements within each entry. Page numbers can run into the last column in text extraction. Verify every page boundary before accepting a value.

All 360 schedule counts matched and every share fell within 0.05 percentage points of DOT’s one-decimal share. The sample contains 4,551,564 schedules across the 30 airports. The Chicago check yields 257,625 on time from 363,008 schedules at ORD (70.97%) and 51,296 from 73,750 at MDW (69.55%). Pool actual counts rather than averaging rounded percentages.

Run node tests/departure-checks.mjs after building. Overlapping mismatches require a source revision review. Months outside the reviewed interval remain explicitly uncovered. Both summaries draw on the same government reporting system. Neither this test nor the publication of a new monthly report proves airport cancellation breakdowns, minutes late or individual route results.

## Operating-carrier reconciliation

Read Table 7A in each monthly Air Travel Consumer Report for September 2025 through September 2026. Use the individual reporting carrier, never a network subtotal. Source URLs and PDF page numbers are in operatorReports.json by flight month. The [first issue](https://www.transportation.gov/sites/dot.gov/files/2025-12/November%202025%20ATCR.pdf#page=33) and [last issue](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=33) both place Table 7A on page 33. Intermediate issues use pages 29 or 33.

December 14 check covered 169 operator rows, 13 national totals and four counts per row in carrierChecks.json. Read total records, on time, cancelled and diverted. On-time percentages in the report divide by all schedules. The local rankings divide by completed flights. Compare integer counts before comparing rates. The operator list changed from 14 to 13 in January 2026 and 12 in June. Do not impute zeros or bridge operating identities across changes.

Of 157 carrier-months in the existing 12-month BTS extract, all 471 schedule, cancellation and diversion comparisons matched. On-time counts matched in 156 cases. In September 2025 Republic reported 28,284 schedules, 393 cancellations, 46 diversions and 23,186 on time. The extract records 23,185 on time, 4,659 late and one unclassified among 27,845 completions. The national on-time figures differ by the same one arrival. The aggregate comparison cannot identify the record or explain the discrepancy. Preserve the local classification until the source can be examined. Do not count the flight in the on-time numerator.

Run node tests/carrier-checks.mjs and node tests/watchlist.mjs after building. Changed counts, incomplete months or different membership require fresh review. For a refreshed extract, revisit the dated exception, comparison period and tests together. Never silently force totals to match. The September 2026 report is available to the watchlist only within this comparison. It adds no rows to the ranking extract or route samples.

## Airport source links

On December 14, 2026, opened all 12 DOT reports through the public web reader. Direct downloads returned HTTP 403 here. Matched the PDF page, airport code, departure percentage and departure count for 360 entries against departureChecks.json. Nine entries spanned page boundaries in extracted text. The next page number was attached to the rightmost count. Compare the printed airport row on the earlier page. For example, [February 2026 flights in the April issue](https://www.transportation.gov/sites/dot.gov/files/2026-06/April%202026%20ATCR%20revised%205-28-2026.pdf#page=23) show 7,923 MSP departures and 15,656 PHX departures. PDF page 24 starts immediately afterward.

The directory and profiles use the validated airport page for each month. Unmatched months have plain labels. Table 5 covers the scheduled count and rounded on-time percentage. Recheck the page numbers for revisions. The [BTS overview](https://www.bts.gov/explore-topics-and-geography/topics/airline-time-performance-and-causes-flight-delays) explains reporting networks. The [table definition](https://transtats.bts.gov/TableInfo.asp?QO_fu146_anzr=b0-gvzr&V0s1_b0yB=D&gnoyr_VQ=FGJ) includes voluntary reporters. Direct TranStats connections reset here. Preserve the extract citation and keep the raw-file audit open.

The [FAA summary](https://www.fly.faa.gov/fly/flyfaa/plaintext.html) and [NOAA METAR search](https://aviationweather.gov/data/metar/) opened. The FAA XML feed returned an update dated December 14 at 19:43:44 GMT. Verified the airport name on each of 15 National Weather Service three-day observation pages. These are additional links and do not change the snapshot data. American exposed its flight status search. Delta returned the status title and United required JavaScript. No airline search was submitted. Check PDF navigation, airline forms and weather links during the next real browser review.

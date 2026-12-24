# TSA calendar verification

The [calendar](/tsa/#thanksgiving) uses the same snapshot as the rest of the tracker. Preserve the existing daily and summary files together when refreshing. The [December 13 cutoff check](tsa-daily-check.json) identifies the daily file, source URLs and fingerprints. The [earlier December 10 cutoff](tsa-calendar-check.json) retains the original HTML fingerprints used by the weekly edition. An official date beyond the snapshot is a coverage difference. It does not update the page automatically.

## Reproduce the check

Download the [current TSA checkpoint table](https://www.tsa.gov/travel/passenger-volumes) and the official year pages for [2025](https://www.tsa.gov/travel/passenger-volumes/2025), [2024](https://www.tsa.gov/travel/passenger-volumes/2024) and [2019](https://www.tsa.gov/travel/passenger-volumes/2019). Keep these outside the site. Name each file fq-c0-tsaYYYY.html, replacing YYYY with the year. Run from the project root.

    python3 scripts/check_tsa_calendar.py "$TABLE_FOLDER"
    npm run build
    node tests/tsa-calendar.mjs

Check the date range whenever the current TSA page rolls into a new year. Review any daily differences against the original table before updating historical expectations. The checker uses the project parser. It checks all stored dates against the downloaded tables, lists additional official dates and leaves the snapshot alone. The tests independently calculate the offsets and baseline arithmetic in the rendered page.

## Reading the comparison

Use the [federal holiday calendar](https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/) to check the fourth Thursday of November. Read Tuesday through Monday relative to that date. A fixed 364-day subtraction can put a comparison in the wrong holiday week. Align each year to its own Thanksgiving.

FlightQuant uses four earlier observations of the same weekday at offsets of 14, 21, 28 and 35 days. Skipping the prior week reduces overlap with travel immediately before Thanksgiving. Other events can still affect those observations. No causal adjustment is implied. Do not substitute zero for a gap or estimate a terminal queue from a national count.

For November 30, 2025, the four Sundays had a combined 10,773,773 screenings. Divide by four to obtain 2,693,443.25. The holiday Sunday had 3,134,613 screenings, 16.4% above that average. It was the highest day of the full seven-day sample of 18,104,378. Recheck that calculation after revisions. Require a complete week for a peak, retain ties, and withhold a weekday change if any of the four dates is absent.

## C1 travel windows

The [travel-window tool](/tsa/#travel-windows) compares the sum over a continuous range with the highest earlier complete sum in this archive. Memorial Day and Labor Day start on the Friday before the holiday. Thanksgiving starts on the Tuesday before. Year-end matches the dates December 18 through January 4, so weekdays vary. The year identifies December even for a January-only selection. Use the date ledger to check the year.

The share parameter uses the holiday ID, zero-based start and day count. The default `?travel=thanksgiving.4.3#travel-windows` shows Saturday through Monday. The [2024 TSA table](https://www.tsa.gov/travel/passenger-volumes/2024) gives 8,728,937 across November 30 through December 2. The [2025 table](https://www.tsa.gov/travel/passenger-volumes/2025) gives 8,724,880 across November 29 through December 1. Sunday rose but the three days together fell by 4,057. The latest stored sample gives 8,510,194 for November 28–30, 2026. Compare that with 2024, the earlier high, even though 2025 is more recent. Incomplete samples cannot set a benchmark. Run `node tests/travel-windows.mjs` after building.

Airport links checked December 14, 2026 include [Chicago O’Hare](https://www.flychicago.com/ohare/myflight/security/Pages/TSA.aspx) and [Midway](https://www.flychicago.com/midway/myflight/security/Pages/tsa.aspx) for checkpoint hours, [San Francisco](https://www.flysfo.com/passengers/flight-info/check-in-security), [Denver](https://www.flydenver.com/security/) and [Dallas Fort Worth](https://www.dfwairport.com/security/) for local wait information, [Seattle](https://www.portseattle.org/Security) and [Philadelphia](https://www.phl.org/flights/security-information/checkpoint-hours) for checkpoint hours. Follow the airport's latest guidance. National counts alone cannot estimate these conditions.

## Holiday return visits

No eligible production sample exists for this local tool. No tracking was installed. If a privacy-permitted aggregate report becomes available for a full December 18 to January 4 observation period, count a consenting browser as active on a local date when a reader changes the window or opens a valid shared comparison. Exclude staff, automated checks, initial default renders and test traffic. Group browsers by the number of distinct active dates within that interval. A browser counts once even if it makes several comparisons that day. This measures observed browser reuse, with possible losses across devices or cleared data. Page views alone cannot establish repeat usage.

Run `python3 scripts/holiday_returns.py "$AGGREGATE_FILE"` on a JSON object with ISO date strings startLocal and endLocal (inclusive), testTrafficExcluded set to true and activeDayCounts containing 18 nonnegative integer counts for one through 18 active dates. Supply only aggregate counts, never identifiers or logs. Report the sample, count active on at least two days and share. An empty sample gives no percentage. Do not use the test fixture as an observed result.

The aggregate contains no location or time zone information. As a conservative review cutoff the command waits until January 4 has ended even at UTC−12. For the December 2026 window, that is January 5, 2027 at 12:00 UTC. The cutoff alone cannot prove eligible traffic or full collection coverage. Check those separately. Tests use an injected clock and fictional counts. No production sample was available on December 14.

## December 14 daily refresh

The four downloaded tables matched 1,443 dates. An independent date and count extraction reproduced all four arrays. December 11 through 13 added 2,468,760, 2,043,097 and 2,258,258 screenings. The seven days ending December 13 total 15,522,189 and average 2,217,456 after rounding. Through December 13 the total is 852,346,295 against 860,318,469 over 347 matched weekdays. The weekly edition and tracker now agree on all 21 source observations.

For a new refresh preserve both JSON files and source HTML. Use scripts/fetch_data.py tsa in an isolated copy. The refresh holds an incomplete or older response and flags revisions to existing counts. Review revisions against the original before replacing a baseline. The rolling seven days can extend into December of the previous year. A 364-day comparison near December 31 can reach January of the same year. Compare unrounded sums before displaying a percentage.

Run the four-table check above and inspect all differences before replacing tsa-daily-check.json. Preserve tsa-calendar-check.json with its weekly edition. Run node tests/tsa-spans.mjs and node tests/weekly.mjs after building. The build rejects inconsistent paired metrics. A failed second replacement restores the previous daily file. If interrupted between writes, restore the pair from one checkpoint before retrying. No reader tracking or measured repeat-use result was added.

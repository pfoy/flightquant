# Weekly review

The [local edition](/weekly/) covers December 7–13, 2026. A separate data cut keeps the [daily tracker](/tsa/) on its existing release schedule. No news record or automated publication is created.

1. Save the [TSA daily table](https://www.tsa.gov/travel/passenger-volumes) and [prior year](https://www.tsa.gov/travel/passenger-volumes/2025) under the filenames in [TSA verification](TSA.md). Confirm the source dates and the stored HTML hashes in tsa-calendar-check.json. Preserve old sources before reviewing a new version.
2. Run `python3 -m scripts.check_weekly /private/tmp 2026-12-07 > /private/tmp/weekly-candidate.json` with the appropriate source folder and Monday. Compare the candidate with src/data/weeklyCounts.json. Require seven actual daily counts in each period. Never fill gaps.
3. Review the interpretation, holiday timing and selected slugs in weeklyEditorial.json. Update the date labels, worked example and guards in weekly.astro for a new edition. The graph in this edition describes declines on all seven days. Rework it if changes have mixed signs. Confirm the largest gap, the denominators and the different one-day and seven-day contexts. Only use previously published links.
4. Build and run node tests/weekly.mjs. Update reviewed expectations only after independent verification. Never promote automatically. A correction requires a dated explanation, a retained prior version, new evidence and another full check.

The first edition totals 15,522,189 screenings versus 15,975,768 the prior week and 16,589,090 on matched weekdays 52 weeks earlier. The weekly difference is −453,579. Monday accounts for −452,127. The remaining six days total −1,452 relative to the prior six matching weekdays. Sunday’s year-over-year gap is −328,169. This describes national checkpoint volumes, with no passenger wait or load factor inference.

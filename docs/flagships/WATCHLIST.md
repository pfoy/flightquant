# Watchlist evidence

December 14, 2026 · [Local page](/watchlist/)

The first two review months use DOT’s [August flight tables](https://www.transportation.gov/sites/dot.gov/files/2026-10/October%202026%20ATCR%20revised%2010-22-2026.pdf#page=21) and [September flight tables](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=23). These are historical domestic reports. The August issue was revised. Use flight months for comparisons and keep the exact versioned report URL. The review dates and page numbers are in airportReports.json and operatorReports.json.

Read Table 5 from left to right within each airport entry. The first pair gives on-time percentages for arrivals then departures. The second pair gives corresponding counts. All 30 August departure counts matched the existing BTS snapshot, and all 30 shares matched to one decimal place with scheduled flights in the denominator. The 28 airports common to the watchlist and Tables 3 and 4 also matched on both rates in both months. Use Table 7A counts for the four operators with the [dated issuer map](ISSUER-QUARTERS.md). Never infer a route rate or nonstop schedule from airport data. Directional saves pair the origin departure observation with the destination arrival observation.

The browser key flightquant.watchlist.v1 holds only selection IDs, review months and a checksum for each reviewed observation. A checksum flags changes to retained observations, including source changes. The UI never accepts numbers from browser storage for display. Only an explicit review replaces the baseline. Retain prior snapshots at refresh and preserve codes within each identity window. A missing baseline, changed source, incomplete pair or older build suppresses differences. Clearing removes only this key. Storage errors leave temporary page state and a warning.

After building, run node tests/watchlist.mjs. It replays the compiled controls with a simulated document and storage. Save an airport, AA and both ORD and LGA directions in August, load September, inspect changes, review one, remove one and clear the rest. Verify the unrelated key survives. Real browser and narrow-screen checks remain open. The browser connection failed at navigation because the desktop app could not attach its network policy.

## Operating airline expansion

The local follow-up extends the original four airline choices to the 12 operators listed in August and September 2026. See [the reconciliation](BTS.md#operating-carrier-reconciliation). The operating list is separate from the four consolidated issuers. Saved airline cards link to the rankings, whose date and completed-flight denominator differ from those of the watchlist. The earlier saved AA, DL, UA and WN IDs, evidence URLs and calculation inputs are unchanged.

## Return visits and concurrent edits

A new save uses the latest available flight month. When the saved edition matches that month, the card can also show “Month to month” with the immediately preceding calendar month. Both observations must be available. The comparison never creates a past review. “Since review” uses the actual saved month and checksum. Missing and revised baselines suppress the comparison until reviewed. Test December to January, a skipped month, one missing endpoint and an older open tab.

Each add rereads the list before merging. Review and removal also require an unchanged saved item. Clear compares the storage value at confirmation with the value at execution. If another tab changed it, inspect the updated list and confirm again. When a write fails, subsequent edits stay in memory, even when removing the final temporary row. Explicitly clearing the list can still remove the original key if accessible and unchanged.

Where available, the [Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/LockManager/request) serializes edits from tabs running this version. Without a lock, a fresh read limits stale edits but cannot guarantee ordering of simultaneous writes. Older clients also operate outside the lock. The storage event updates other tabs. A restored page rereads the saved key unless it has temporary changes.

For browser review, open two tabs on the same origin. Add different selections before switching back. Confirm both appear. Change a review in one tab while the other shows the previous month. Test a pending clear while adding a third selection. Repeat with storage blocked, then with a failed write after a successful save. Removing temporary items must preserve the prior saved list. Verify keyboard focus and screen reader messages. The automated test simulates these events and does not establish real browser behavior.

## Thirteen flight months

The expanded history runs from [September 2025](https://www.transportation.gov/sites/dot.gov/files/2025-12/November%202025%20ATCR.pdf#page=23) through [September 2026](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=23). Use the exact operatorReports.json URL and the airportReports.json page for each month and airport. The edition month is later than the month flown. Read the final count on each page carefully where PDF extraction joins it to the following page number.

- Rechecked the page, both rates and both counts for the existing 60 entries and added 330 earlier entries. All 360 overlapping departure rows agreed with departureChecks.json. For the 28 shared airports, all 364 arrival percentages matched Table 3 and all 364 departure percentages matched Table 4. The tables share a reporting system. September 2026 covers 371,301 departures and 371,268 arrivals in the watchlist. The BTS annual comparison still ends in August.
- ORD departed on time on 78.3% of 28,867 schedules in September 2025 and 69.6% of 32,301 in September 2026. The 8.7 percentage point decline over a year and 3.1 point improvement since August answer different questions. Do not combine airport rates into a directional rate. The operator series uses DOT Table 7A throughout, including the disclosed September 2025 Republic discrepancy.
- Save the report URL once per month in the page data. Reconstruct the original measure keys in their original order before hashing. The pre-change and new versions matched all 1,824 review signatures for 30 airports, 12 current operators and 870 directional pairs across the two original months. This check used generated selections only. No user storage was inspected.
- Show a year comparison only for the exact calendar month a year earlier. Omit a duplicate comparison if it is already the saved baseline. Suppress changes for a revised, unavailable or newer saved baseline. Monthly rows list the two measures separately with counts and links. Review airportReports.json and its test digest together on refresh. Check disclosure controls and narrow tables in a real browser before accepting M8.

## Saved departure comparisons · P2.05

The /on-time/ comparison and /watchlist/ share a separate browser key, flightquant.comparisons.v1. It contains an ordered list of pairs and exact start and end months, with optional edition references from P2.06. The order of the two airports matters for reading the chart. Repeated saves of the same selection occupy one entry. No rates, passenger details or personal visit dates are copied. The comparison window is derived from the departure board, independently of the watchlist's Table 5 editions.

A single month stays available while it remains in the comparison window. A saved year requires the exact twelve months. Expired entries remain removable. When both airports are covered, a separate link offers the current window with explicit dates. Following it leaves the saved dates unchanged. Current-year links include the ending month. Historical links without an ending month retain their rolling behavior. A source revision can change a displayed result for the same dates.

Storage changes refresh other tabs and invalidate pending clear confirmations. Web Locks serialize cooperating writers where supported. The fallback reads immediately before writing but simultaneous writes without Web Locks can still race. Storage errors leave the airport controls and share link usable. Clearing comparisons never removes the watchlist key.

After building, run `node tests/saved-pairs.mjs`, `node tests/saved-pair-controls.mjs` and `node tests/watchlist.mjs`. With Playwright and its Chromium installed, run `node tests/browser/saved-pairs.cjs` from the build root. The optional CHROMIUM_PATH selects a local test executable. The test serves dist in an isolated browser context with external requests blocked. It uses two tabs and a 320-pixel touch viewport. Physical-device checks remain separate.

## Comparison changes · P2.06

A new save includes a reference to the current reviewed edition alongside the pair and dates in the same browser key. Existing string entries remain readable. Choose **Start tracking changes** to establish their baseline. No historical visit is inferred. The reference consists of the public review date and a SHA-256 digest of that edition. It is the same for every reader. No flight counts are read from storage.

The first edition covers September 2025 through August 2026. There is no earlier edition in this release. On a subsequent verified refresh the two pages compare pooled counts taken from retained editions. A fixed-month save only compares the same flight month. An expired year may show the saved and current 12-month windows separately. They overlap and can differ in schedule mix. A window change does not establish a correction. Saving the newer dates is a separate choice. Only **Mark revision reviewed** replaces the baseline for a correction. Clearing or removing entries removes their references.

### Refresh procedure

1. Reconcile the BTS extract with DOT Table 5 and check all sources and issue dates. Run `node tests/departure-checks.mjs` after rebuilding. Keep source versions and prior product checkpoints. The primary table verifies scheduled totals and rounded percentages. The exact on-time counts come from the extract.
2. Run `node scripts/review-pair-edition.mjs` from the repository root. This read-only check compares the departure board with the separate Table 5 transcription in airportReports.json. Its evidence digest covers each source page URL, rounded share and pair of counts. Compare the output with the last review. Inspect entering and leaving months, changed airport coverage and all revisions to overlapping flight months, including offsetting changes. The first edition has no prior comparison. A changed digest calls for source review. It cannot authenticate the original files.
3. Run `node scripts/pair-edition.mjs` to print the candidate. Confirm all 12 months and 30 airport histories. Append the approved object to src/data/departureEditions.json with the actual review date. Keep the existing objects and key order intact. Never insert an artificial date or overwrite a prior edition. The edition contains [on-time, scheduled] counts in flight-month order.
4. Rebuild and run `node tests/pair-evidence.mjs`, `node tests/pair-notices.mjs`, the saved-pair suites and the two-tab browser check. Update pinned test examples when advancing the edition. A missing or mismatched latest edition suppresses notices. An absent baseline suppresses numeric changes. An older page cannot acknowledge a newer revision. Check the compressed page size as the archive grows.

The test-only corrections and window shifts are synthetic. No background jobs, personal identifiers, outbound alerts or analytics were added.

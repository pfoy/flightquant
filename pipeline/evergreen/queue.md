# Evergreen queue (2026-12-13)

Measured with `python3 pipeline/evergreen/dupe_check.py dist airports airlines calculators guides news -v`
after a build. "Unique" = words in paragraphs that appear on fewer than 3 pages of the section.

| Section | Pages | Repeated % | Median unique words | Under 250 |
|---|---|---|---|---|
| airports | 15 | 11% (cross-link card + live FAA sync line) | 317 | 0 |
| airlines | 12 | 15% (cross-link cards) | 242 | 7 (noindexed) |
| calculators | 5 | 0% | 549 | 0 |
| guides | 6 | 0% | 734 | 0 |
| news | 18 | 0% | 357 | 0 |

## P1 data pages (one per push)
1. ~~`/tsa/` TSA checkpoint tracker~~ done push 1 (2026-12-13): 2019/2024/2025/2026 daily, YoY, 7/28/91-day, YTD, monthly, holidays, top 10.
   Later: add Jan 2020 (or all of 2020) so 2019's year-end period fills in; consider 2023.
2. `/airlines/` 10-K financials tracker (needs 5-year history in fetch_data.py)
3. `/airports/` hub delay & weather board (needs a rolling faa/metar history file)

## P2 rewrites
Done push 1: airlines/hlt, bkng, mar, abnb, ccl, rcl, aal, dal (deep files in src/data/airline-deep/, re-indexed).
Next (airports need the deep mechanism wired into the airport template first, see EVERGREEN.md):
1. `airports/atl` (289)
2. `airports/sea` (295)
3. `airports/mia` (298)
4. `airports/mco` (300)
5. remaining airlines without deep files: ual, luv, alk, jblu (indexed, check unique words after build)

## Fact follow-ups found in push 1
- companies.ts `fleetOrScale` lines for other companies are rough "~" figures; check each against its latest 10-K (Hilton fixed).
- companies.json `cashB` for AAL is $1.06B vs the 10-K's $954M cash and equivalents: check which XBRL tag fetch_data picks (restricted cash included?) and label it.
- Carnival is now Carnival Corporation Ltd. (Bermuda, NYSE only, May 2026): update name in companies.ts.

## On-time tracker (Dec 13, 2026)
- /on-time/ live with Sep 2025 to Aug 2026 BTS data. The Sep 2026 file (and Aug 2025, needed for year-over-year) failed: the transtats server reset the connection repeatedly.
  Refresh: download the missing months into a folder, then `python3 scripts/bts_ontime.py <folder>` (or `--fetch <folder>`). Year-over-year columns appear automatically once the same month a year earlier is in the data. Refresh monthly.
- Next: add each airport's on-time row to its airport page and each airline's row to its airline page.

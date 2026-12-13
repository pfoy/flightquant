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
1. `/tsa/` TSA checkpoint volume tracker (data ready: src/data/tsa_daily.json, 2026 + 2025)
2. `/airlines/` 10-K financials tracker (needs 5-year history in fetch_data.py)
3. `/airports/` hub delay & weather board (needs a rolling faa/metar history file)

## P2 rewrites: next 12
Noindexed now (under 250 unique words), thinnest first:
1. `airlines/hlt` Hilton (213)
2. `airlines/bkng` Booking Holdings (214)
3. `airlines/mar` Marriott (227)
4. `airlines/abnb` Airbnb (228)
5. `airlines/ccl` Carnival (238)
6. `airlines/rcl` Royal Caribbean (238)
7. `airlines/aal` American Airlines (242)
Indexed but under 300 unique words (rewrite next; airports need the deep mechanism wired first, see EVERGREEN.md):
8. `airlines/dal` Delta (250)
9. `airports/atl` (289)
10. `airports/sea` (295)
11. `airports/mia` (298)
12. `airports/mco` (300)

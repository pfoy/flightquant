# Phase 1 maintenance and validation

December 14, 2026 · [Roadmap](README.md) · Local evidence only

## Each refresh

Use the [local archive runbook](REFRESH.md) to retain reviewed inputs and rendered pages together and verify a recovery in isolation.

Preserve the reviewed inputs, source references, timestamps and local checkpoint before replacing any series. Compare the working tree with the previous checkpoint and check for concurrent newsroom changes. Use a separate working copy for staged inputs. Keep failures visible and keep incomplete candidates out of reader results.

| Surface | Refresh and review | Stop or withhold when |
|---|---|---|
| Airport conditions | [Airport brief](AIRPORTS.md) and scripts/record_faa.py. Compare observed and fetched UTC times and restriction scope. | Missing, failed or stale reporting cannot support current conditions. |
| Historical flight outcomes | [BTS](BTS.md) and [routes](ROUTE-CELLS.md). Reconcile monthly archive identities, totals and samples. | Missing archive provenance, unsupported operator joins or sparse options. |
| TSA | [Archive checks](TSA.md) and [weekly review](WEEKLY.md). Date each cut independently. | Gaps, changed fingerprints or a holiday comparison that needs a new explanation. |
| Disruption help | [Audit](DISRUPTION-AUDIT.md). Revisit regulator links, effective dates, carrier commitments and exceptions. | Changed legal scope, unresolved itinerary or unsupported eligibility. |
| Manufacturer and airline results | [Airbus](AIRCRAFT.md), [Boeing](BOEING.md) and [issuer quarters](ISSUER-QUARTERS.md). Reconcile periods and preserve versions. | Inconsistent measures, uncertain rights, changed filings or unsupported operating relationships. |
| Saved selections | [Watchlist](WATCHLIST.md). Retain prior reports and check identity windows. | Older or revised baseline, missing evidence or unavailable storage. Never infer a route from its endpoints. |

## Reproduce the local checks

Use a fresh output folder outside the project for downloaded data and reports. Run these commands from the repository root after setting WEEKLY_TABLE_FOLDER to the archived HTML matching tsa-calendar-check.json, DAILY_TABLE_FOLDER to the separate HTML matching tsa-daily-check.json and LIVE_INDEX to a fresh copy of the public search index. The December 14 review used /private/tmp and /private/tmp/fq-e2-current-search.json. Temporary evidence may expire.

```sh
set -e
npm run build
for suite in tests/*.mjs docs/flagships/test-pilot.mjs; do node "$suite"; done
python3 -m unittest discover -s tests
python3 scripts/check_facts.py
python3 pipeline/evergreen/check_deep.py
python3 pipeline/evergreen/dupe_check.py dist airports airlines calculators guides news -v
python3 scripts/check_release.py "$LIVE_INDEX"
python3 -m scripts.check_tsa_calendar "$DAILY_TABLE_FOLDER"
python3 -m scripts.rehearse_weekly "$WEEKLY_TABLE_FOLDER"
python3 tests/render_status.py
node tests/flagship-audit.mjs --sources
git diff --check
```

The weekly drill recompiles the 21 production observations against verified HTML hashes. A temporary copy receives a synthetic 1,000 additional screenings on December 8. The changed weekly total and comparison must render. Restoring the original input must reproduce the exact HTML. The working newsroom, TSA daily data and weekly input must keep their hashes. Rehearsal passed. No exercise data is eligible for publication.

For a real correction, save the previous version and evidence, identify affected dates, correct the source snapshot, explain the change beside affected results, and rerun dependent checks. If any check fails, keep the reviewed edition. To roll back a candidate, restore only the affected inputs and interpretation in an isolated copy and rebuild. Recheck the public news index before any separately authorized release. Never revert unrelated newsroom work.

## E2 audit

The local build had 103 pages. The 45 newsroom URLs, titles and excerpts matched the independently downloaded public search index. The bundle checker tests internal destinations, assets, anchors, canonical links and discovery indexes. This comparison does not certify full story body identity. The working news data SHA-256 remained 62900d1f69a8dd16b8115cf98294b5c14705e87aed2c4ce7da1c2822d553bac1.

The static product audit inspected 36 pages, 158 scrollable table regions, 83 input controls and 186 simple fragment references. The largest initial HTML plus directly referenced local CSS and JS was /on-time/ at 64,063 gzip bytes in the audited build. This estimate excludes images, fonts, third-party scripts and subsequent requests. It cannot establish mobile load time or Core Web Vitals.

The inventory found 159 distinct HTTPS targets after removing anchors. Reopened the FAA text report, NOAA METAR page, American, Delta and United status destinations, DOT refunds and commitments, EU passenger rights and UK CAA cancellations. United returned a JavaScript requirement. The targeted checks do not certify every external link or interactive lookup. Retest changing company feeds, regulator links and dated PDFs before publication.

## Open acceptance work

- Browser navigation failed because the desktop app could not attach the required network policy. Repeat in an updated supported browser environment. At 320px and desktop, verify skip links, keyboard focus, readable wrapping, labelled horizontal regions, and no document overflow. Test script-free fallback, a stale page on tab resume, disabled storage, cross-tab updates and receipt printing. Measure real load, interaction and layout behavior under mobile conditions.
- Recheck the watchlist across saved editions, missing carrier periods, correction and removal. Observe actual return use of the holiday calendar. Keep analytics and publication changes separate.
- The August 2026 BTS ZIP connection reset returned zero bytes. Use the original reporting-carrier ZIPs with validated provenance when available. Tables summarizing airline or airport outcomes cannot unlock individual routes.
- Retain the three unresolved Airbus months, direct post access checks and quarterly-only Boeing scope. Review manufacturer rights and actual revisions before accepting M6.
- No private backup destination is configured here. Keep checkpoints local. Do not push this working history to public origin.

## Phase 1 acceptance audit · December 14

An isolated extraction of fee48bd built 103 pages with the workspace dependencies. Another extraction of 1cea29b rebuilt the production reference. The latter differs from af41d42 only in three documentation files. No working source files were linked into either build. Run these checks with distinct output folders and a fresh public search index.

    python3 scripts/check_release.py "$PUBLIC_INDEX" --root "$CANDIDATE_DIST"
    node scripts/check_newsroom.mjs "$REFERENCE_DIST" "$CANDIDATE_DIST"
    node tests/newsroom-preservation.mjs

The public index matched 45 article URLs, titles and excerpts. Between the two builds, SHA-256 matched for all 45 article-wrap elements, their NewsArticle JSON-LD blocks and 49 distinct local image files. This comparison checks the rendered story including citations, figures and updates. It excludes adjacent news cards, the shared header and product links outside the article. The remote check covered the index only. An intentional editorial update requires comparing with a refreshed reference and retaining that update.

The static audit covered 36 product pages, 163 labelled scroll regions, 84 controls, 187 internal fragment links and 165 external targets. The largest initial HTML plus directly referenced CSS and scripts was 65,796 compressed bytes on /on-time/. The external inventory counts destinations. It does not test their availability. Chrome discovery and the local Astro preview worked. Opening the preview failed at network policy attachment. The browser client also could not confirm closing the temporary tab. The local preview was stopped.

| Gate | Verified locally | Remaining evidence |
| --- | --- | --- |
| M1 | 360 airport-month schedule and departure-rate comparisons, Chicago example, 15 profile histories, 435 pairs, 10,440 monthly chart checks and narrow Chromium checks with and without scripts | Original flight records for cancellation and delay distributions, physical phone review |
| M2 | Timestamp expiry, missing and restricted observations, sampled change history, three live feed checks, isolated failure builds, phone filters and simulated browser resume | Sustained collection cadence and a real suspended-device check |
| M3 | Reporting scope, operator lookup, 91 airline pairs over shared months, six directions and suppression on fixtures, 390 DOT airport totals and 7,020 reference time bands, local airport clock with source links, offline explorer | Original archives and receipts, operator IDs from actual flights, reconciled real route samples and reader tradeoff check |
| M4 | 1,443 daily counts, Thanksgiving baseline and 219 travel windows | Real browser use and eligible repeated visits. December 18 through January 4 has yet to begin |
| M5 | Dated rights checks, carrier terms, local print strings and simulated controls | Browser and traveler walkthrough, physical page layout and privacy check, source refresh before release |
| M6 | Eight 2026 Airbus months, Q3 match, 2022 adjustment, buyer evidence and quarterly Boeing filings | Missing January, February and May statements, direct link review and reuse review |
| M7 | Accepted locally. Four issuers, eight quarters, 37 filings, 32 matched operating quarters and 16 year-over-year comparisons | Preserve acceptance through refresh |
| M8 | Thirteen monthly editions, annual comparisons, 1,824 compatible review signatures, stale edits, disabled storage, correction and removal simulations. Saved pairs tested across two Chromium tabs with blocked storage, revision review, stale builds and touch emulation | Cross-tab review dates for the original watchlist, physical device controls and mobile performance |

For a browser retest use a Codex desktop installation that can attach its network policy. Test the latest isolated build. The public deployment predates the focused sprints. Recheck the open acceptance work above and report browser, viewport, date and observed results separately.


## Isolated retest of ef30977

A fresh Git archive built 103 pages using only the installed dependencies from the workspace. The new public index matched the same 45 articles. The 1cea29b comparison matched all 45 rendered articles, their structured data and 49 local images. Across 36 product pages the static audit counted 163 labelled scroll regions, 87 controls, 188 fragment targets and 190 distinct external URLs. Initial HTML with direct scripts and styles measured 68,991 compressed bytes on /on-time/ and 26,456 on /watchlist/. These are file sizes only.

The daily TSA check reproduced all 1,443 counts and source fingerprints. The weekly drill rejected the later HTML fingerprint, then reproduced 21 counts using its own archive. The synthetic correction changed both weekly numbers and rollback restored exact HTML without changing the source snapshots or news. Three additional builds exercised expired, failed and missing airport feeds.

Chrome discovery and loopback preview startup succeeded. The desktop client still required a network policy for attachment. The local server stopped. Closing the test tab could not be confirmed. No browser pass was recorded. The September 2026 TranStats ZIP connection reset and no original ZIPs were present in the archive cache. No eligible holiday return report was found. The new cutoff check rejects unfinished periods. M7 remains the only accepted outcome.

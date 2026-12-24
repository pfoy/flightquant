# Phase 2 · Decisions before booking

**Phase 2 closed December 24, 2026.** The current release includes the [airport code directory](/airport-codes/), FAA and weather reports, airport and airline comparisons, hourly departure history and traveler help. The directory uses 435 public-use airports flagged for scheduled service in the December 24 FAA NASR file. Regenerate the data with `scripts/airport_directory.py`. The CSV and directory share one dataset.

The watchlist, saved pairs and change notices were retired. Old watchlist URLs lead to the on-time tool. Route rankings remain unpublished where evidence was insufficient. The original estimates, local checkpoints and next actions below are historical.

## Archived planning notes

[Product desk](README.md) · [Phase 1 acceptance](MAINTENANCE.md) · December 15, 2026

[Competitive research and Chicago test](COMPETITION.md) · Research sprint P2.00 completed December 15.

Estimate **36 development sprints**. The first 14 define the initial release sequence. Another 22 cover deeper comparisons, predictions, maps, disruption support and maintenance. These are planning units, not calendar deadlines. Work that lacks evidence can end with an explicit decision to withhold a feature.

Start with comparisons that can use the verified airport reports. Move to the next independent sprint when a source is unavailable. Reassess after each pair. The first six sprints aim to let a traveler compare two choices, check the evidence and return to the same decision.

## First release sequence

| Sprint | Reader outcome | Finish when |
|---|---|---|
| P2.01 · Airport consistency (complete locally) | See how often each airport led month by month alongside the pooled rate | All 435 pairs reconcile with the checked months. Explain why MDW led in seven months while ORD had the higher pooled share. Swaps, ties, missing data and a phone layout work. |
| P2.02 · Airline comparison (complete locally) | Compare two operating carriers on a common period | Show scheduled volume, arrival coverage and cancellations. Resolve or disclose unclassified arrivals. Test operator and marketing names separately. |
| P2.03 · Seasonal view (complete locally) | See monthly differences in a chart and equivalent table | Keyboard and touch users can inspect counts, gaps and missing values without relying on color. |
| P2.04 · Industry view (complete locally) | Compare operating performance and quarterly results | Match existing issuer evidence to operators and quarter dates. Flag partial coverage and avoid causal claims. |
| P2.05 · Saved comparisons (complete locally) | Reopen an airport pair and period on the same device | Explicit save, remove and clear work across tabs. Explain expired periods and test blocked storage. |
| P2.06 · Change notices (complete locally) | See what changed since a saved visit | Show previous and current dates and values only after a verified refresh. No outbound notifications or identifiers. |
| P2.07 · Route evidence (blocked) | Inspect a directional city pair and its reporting scope | Require original BTS archives, retrieval receipts, verified operators and reconciled monthly counts under [the route rules](ROUTE-CELLS.md). |
| P2.08 · Reliability rankings (awaiting P2.07) | Compare eligible flights by direction, operator and departure window | Reproduce the six pilot directions, test ranking sensitivity and suppress thin or incomplete samples. Flight-number rankings require stable identity across dates. |
| P2.09 · Historical fares | Understand the price sample and its limits | Check the current DOT fare survey, changes in reporting, itinerary definitions, reuse and sampling weights. Reproduce one primary table before publishing estimates. |
| P2.10 · Fare comparisons | Compare typical fares for two airport choices | Match quarter, trip type and geography. Display sample size, currency and exclusions. Keep fares separate from flight-level reliability. |
| P2.11 · Aircraft reporting | Check each manufacturer's monthly deliveries | Resolve missing Airbus statements, review Boeing source access and permissions, and reconcile dates and revisions against quarterly disclosures. |
| P2.12 · Order tracker | Explore orders, cancellations and deliveries over time | Separate gross, net and adjusted measures. Leave missing periods blank. Link each total to the source and verify a restatement. |
| P2.13 · Discovery | Find useful tools from existing airport, airline and guide pages | Add relevant contextual links. Verify canonical URLs, crawlable fallbacks, unique content and navigation. Keep parameter variations out of the sitemap. |
| P2.14 · Release audit | Reach a complete decision from search or a saved visit | Run phone, keyboard, performance and source checks, compare the live newsroom inventory, rehearse rollback and document any withheld features. |

## Comparison rules · P2.02

Start with Republic Airways (YX) in September 2025. [DOT Table 7A, page 33](https://www.transportation.gov/sites/dot.gov/files/2025-12/November%202025%20ATCR.pdf#page=33) shows 28,284 schedules, 393 cancellations, 46 diversions and 23,186 on time. FlightQuant agrees on the first three counts. Its 27,845 completions include 23,185 on time, 4,659 late and one unclassified arrival. The extra on-time count in the report is consistent with the gap but does not identify a flight or prove why the series differ.

- Keep both versions and their reporting scopes. Reconcile all operators and dates before enabling a comparison. Do not silently classify the unmatched arrival.
- For an uncertain row, compare the bounds with no unknown arrivals counted on time and all unknown arrivals counted on time. Withhold an ordering if it can reverse or tie. Preserve the observed counts in either case.
- Test YX, a carrier absent in one month, swapped carriers, ties, conflicting operator codes and a shared URL. Use only common months, explain exclusions and show both denominators. Confirm keyboard, phone and script-free access. Keep the 12-month extract distinct from the 13-month watchlist.

## Additional sprints by dependency

The sprint IDs are stable references. P2.14 audits the first release. P2.36 audits the larger program. Keep an evidence-dependent feature private when its inputs fail review and move to an independent task.

### A flight number is only the start

| Sprint | Reader outcome | Finish when |
|---|---|---|
| P2.15 · Flight identity | Find the intended carrier, number and leg | Verify reporting ID, direction, service dates and scheduled local time from archived records. A reused number offers choices. Unsupported codeshares remain unresolved. |
| P2.16 · Service history | See when that leg actually operated | Split schedule changes and seasonal gaps. Reconcile one multi-leg number and one retired service manually. A past record makes no future service claim. |
| P2.17 · Delay distribution | See the risk of a seriously late arrival | Account for every schedule. Show completions, 15+ and 60+ minute arrivals, cancellations, diversions and unknowns. Explain missing minutes and suppress unsupported percentiles. |
| P2.18 · Compare departures | Choose between two actual services | Match direction and calendar coverage. Repeat with equal monthly weights and leave one month out. Flag any reversal. Share a URL that reproduces the evidence. |

### Timing and prediction

| Sprint | Reader outcome | Finish when |
|---|---|---|
| P2.19 · Airport clock (complete locally) | Inspect the pattern at a departure airport | Reconcile the 390 airport-month rows in [Table 4](departure-hours.csv). Keep 23:00–05:59 intact. Show missing denominators and the accessible table. No pooled hours or recommended flight. |
| P2.20 · Departure windows | Compare the same trip at different hours | After P2.07, derive local windows from scheduled times. Check midnight, sparse cells, seasonal gaps and all-day totals. Reuse [shared-month rules](ROUTE-CELLS.md). |
| P2.21 · Forecast benchmark | Learn whether estimates improve on simple history | Freeze a prediction time and define the outcome before testing. Use only inputs available then. Compare past seasonal and rolling baselines on later, unseen months. Retain the dated evaluation. |
| P2.22 · Forecast decision | See probabilities only where they hold up | Require lower Brier score than the strongest baseline in two successive held-out periods, inspect calibration by airport and season, publish uncertainty and exclusions. Otherwise retain descriptive history. |

### Disruptions and maps

| Sprint | Reader outcome | Finish when |
|---|---|---|
| P2.23 · Airport event history (complete locally) | Tell when an official notice first appeared or changed | Compare archived observations, source time and expiry. Test duplicates, missing polls, clock skew and revised restrictions. Distinguish first observed from actual start. |
| P2.24 · Disruption board (complete locally) | Identify which airport conditions deserve attention | Rehearse a validated refresh, interrupted feed and recovery. Remove current labels after expiry. Require demonstrated refresh cadence before offering live status. |
| P2.25 · Traveler next steps (complete locally) | Reach help from the relevant notice | Confirm carrier handoffs, current regulator sources and print privacy with representative itineraries. Airport notices never decide individual compensation. |
| P2.26 · Airport map (complete locally) | Compare covered airports geographically | Check airport coordinates against a permitted primary source. Map and list expose identical time, status and coverage. Keyboard users can reach every result. |
| P2.27 · Route map | Inspect observed nonstop links and direction | After P2.07, verify each drawn direction against monthly counts. Shared URLs preserve filters. Gaps never imply no service today. |
| P2.28 · Seasonal map | Inspect changes between comparable months | Use one scale, labeled gaps and a readable table. Match each map value to a source row. Test mobile interaction and reduced motion. |

### Returning travelers and industry readers

| Sprint | Reader outcome | Finish when |
|---|---|---|
| P2.29 · Saved flight choices | Revisit a leg after a new data release | After P2.16, test reused numbers, changed schedules, corrected months, unavailable records and deletion. Never silently substitute another leg. |
| P2.30 · Alert pilot | Choose which changes matter | Start with in-browser previews. Test deduplication, quiet periods, revoked consent and a stale source. External delivery requires opt-in, a reviewed provider, removal tests and separate activation. |
| P2.31 · Airline dashboard (complete locally) | Compare airline capacity, unit cost and reliability over time | Preserve original and amended filings. Validate annual bridges and show domestic operator coverage separately. No inferred financial effect from a delay. |
| P2.32 · Fleet changes | Trace a delivery back to a model or customer | After P2.11, reconcile revisions to issuer totals. Distinguish ordering, delivery, arrival and entry into service. Exclude unsupported assets. |

### Distribution and durability

| Sprint | Reader outcome | Finish when |
|---|---|---|
| P2.33 · Evidence downloads | Reproduce one comparison offline | Export counts, periods, formulas, source links, vintage and missing fields where permitted. Round-trip a CSV independently. Check spreadsheet formula injection. |
| P2.34 · Search and newsroom | Move from a story to the relevant comparison and back | Test links from published articles without modifying newsroom records. Require useful unique evidence, stable canonicals and index checks before creating any landing pages. |
| P2.35 · Refresh resilience (complete locally) | Keep the last reviewed result available through failures | Replay checksum changes, duplicate inputs, late corrections, concurrent writes and missing coverage. Restore data and HTML by digest. Document operator steps and resource costs. |
| P2.36 · Acceptance review | Complete the journey from search through return visit | Check mobile, keyboard, screen reader, print, offline fallbacks, source links, privacy and production inventory. Record observed user tasks, exclusions and a rollback target. Reassess every Phase 1 outcome separately. |

## Sequence and decision points

1. **Start with P2.01–06.** Reuse the airport comparison, departure checks, operator reports and watchlist. Verify Chicago and one comparison where the pooled and monthly leaders agree. After P2.03, ask five travelers to identify the two denominators and interpret a reversal. A proposed usability target is four correct unaided explanations. Record actual sample size and report untested tasks as pending.
2. **Open P2.07–08 only with reconciled archives.** Keep the existing floor of 100 observations and three shared months per metric, with the [sensitivity checks](../../scripts/route_overlap.py). If files remain unavailable, advance P2.19, then P2.23–26, P2.31 and P2.35 as inputs permit. Never synthesize a route from two airports. P2.09–10 are conditional on finding defensible fare samples and demonstrated reader interest.
3. **Review P2.11–14 before expanding coverage.** Keep empty manufacturer periods visible. For a first release, list every included tool and withheld claim. Log tested paths and exclusions. A successful build alone cannot close a browser or source check.
4. **Scale verified comparisons.** P2.15–18 and P2.20–22 depend on flight-level data. P2.27–30 follow their evidence and privacy prerequisites. P2.32–34 build on reviewed data and eligible pages. Finish with P2.35–36 and leave any unpassed test open.

The proposed forecast and usability thresholds are product decisions to test. No visitor sample, provider contract or predictive advantage has been established. Re-estimate after the first six sprints. At every checkpoint review comparison completion, source inspection and saved returns with eligible denominators and privacy constraints. Keep these operational measures separate from accuracy tests.

## Publication and measurement

Keep the newsroom independent. Work locally on product checkpoints. Compare releases against the latest live inventory before a separately authorized deployment. Preserve the eight Phase 1 outcomes. Revisit M1–M3 during comparisons and route work, M4–M5 during traveler testing, M6–M7 during industry work and M8 during saved visits. Automated tests cannot establish actual repeat use.

For each sprint record the source window, eligible and excluded counts, browser checks, remaining uncertainty and next action in the [release log](README.md#release-log). Evaluate comparison completion, source visits and return use only where privacy settings and available evidence allow. No tracking is enabled by this plan.

## Traveler walkthrough after P2.03

Pending recruitment. Zero participants tested. Use the September 2025 through August 2026 window. Ask five consenting travelers individually, without hints. Keep anonymous counts only.

1. Open the Chicago airport comparison. Which airport led across all flights and which led in more months? Explain how both answers can be right. Find the January gap.
2. Select Dallas and explain whether the same reversal occurs.
3. Compare American and Allegiant. What flights enter each on-time percentage? Why does the leader change?

Score one complete explanation when the reader distinguishes pooled departures from equal monthly votes and completed arrivals from scheduled flights, then explains the reversal. Target four of five. Record actual attempts, unaided successes and common errors. For review after the task, ORD led overall, MDW led seven months and its January lead was 11.90 points. DFW led both measures. American led on completions, Allegiant on schedules including cancellations and diversions.

## Six-sprint review · December 15, 2026

P2.01–06 are built locally. The remaining estimate is 30 planned sprints, including evidence reviews that may end in a decision to withhold a feature. No return-visit, comparison completion or source-click rates are available. The five-traveler study has zero participants. Keep its threshold provisional.

P2.07 starts with original BTS archive receipts and directional coverage. If input evidence remains unavailable, record the gap and advance P2.19 without releasing flight or route rankings. Revisit the remaining estimate after the route evidence review.

## Route review and airport clock · December 16, 2026

The [archive retry](p207-archive-review.json) recovered zero of 13 original months. P2.07–08 remain blocked. P2.19 is complete locally using DOT airport percentages. Seven of 36 planned sprints are complete locally, leaving 29 including blocked work. Continue with P2.23 while awaiting the original ZIPs and receipts.

## Airport event history · December 17, 2026

Eight of 36 sprints are complete locally. Of the 28 remaining, P2.07–08 still await original BTS evidence. P2.23 covers seven archived reports. That short sequence cannot establish a dependable refresh cadence. Continue with P2.24.

## Disruption board · December 17, 2026

Nine of 36 planned sprints are complete locally. Of the 27 remaining, P2.07–08 await original BTS evidence. P2.24 keeps dated snapshots because isolated refresh tests cannot establish production cadence. Continue with P2.25.

## Traveler next steps · December 17, 2026

Ten of 36 planned sprints are complete locally. Of the 26 remaining, P2.07–08 await original BTS evidence. Continue with P2.26. Retest the United form in an interactive session before release.

## Airport map · December 17, 2026

Eleven of 36 planned sprints are complete locally. Of the 25 remaining, P2.07–08 and the P2.27 route map still depend on verified flight archives. Continue with P2.31 under the fallback sequence. The airport map covers 15 hubs and draws no routes.

## Airline dashboard · December 18, 2026

Twelve of 36 planned sprints are complete locally. Of the 24 remaining, the route work still depends on verified BTS archives. Continue with P2.35 under the fallback sequence. Keep the final P2.36 release review open.

## Refresh resilience · December 19, 2026

Thirteen of 36 sprints are complete locally, leaving 23 including blocked work. The [local recovery drill](REFRESH.md) closes the independent fallback sequence. Resume P2.11 under the initial release review. Revisit P2.07–08 once original archives are available. Keep P2.09–10 subject to the fare evidence and interest checks. P2.36 remains open.

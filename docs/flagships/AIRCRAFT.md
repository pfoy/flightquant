# Aircraft activity desk

December 14, 2026 · [Local page](/aircraft/) · [Phase 1](README.md)

## Evidence boundary

The Airbus website terms reviewed on December 14 restrict content extraction and reuse. Keep the previously staged manufacturer spreadsheet outside the project. Its ZIP integrity check establishes no publication rights. The [Boeing site terms](https://www.boeing.com/terms-of-submission-and-privacy-policy/site-terms) also restrict republication. Do not copy manufacturer files or build a feed from those sites without resolving rights. The current editorial series uses individually checked factual statements issued separately by Airbus Aircraft and the issuer's public financial disclosures. It contains original calculations and commentary. No newsletter, PDF, spreadsheet, image or post was reproduced. Confirm reuse scope again before publication.

## Activity, publication and observation

The records in src/data/aircraftActivity.json use period for the month of activity, published for a dated release and checked for the date of the editorial check. Preserve null for an unconfirmed date. Relative ages on social posts do not establish release dates. Six of eight monthly entries have dated posts. March and June posting dates remain open. January, February and May lack individual issuer links. No extrapolation from cumulative disclosures. Customer examples are selective. A named lessor may place aircraft with multiple operators. A null customer on a confirmed transaction is undisclosed. Omission of the example means we have no selected event.

- [March](https://www.linkedin.com/posts/airbus_a220-a320neo-a330neo-activity-7448033020151910400-sZcC), [June](https://www.linkedin.com/posts/airbus_a330neo-versatilechampion-activity-7480647089442496513-5cjZ), [July](https://www.linkedin.com/posts/airbus_a320neo-activity-7491377191855906816-w4sb) and [August](https://www.linkedin.com/posts/airbus_a350-activity-7502752828608835585-yC3x) have individual Airbus Aircraft posts. The July example also checks against [SMBC Aviation Capital’s July 20 announcement](https://smbc.aero/news/2026/smbc-aviation-capital-announces-landmark-200-aircraft-orders-airbus-and-boeing). Only the Airbus portion enters that example.
- The [September update](https://in.linkedin.com/company/airbus) and [October and November updates](https://uk.linkedin.com/company/airbus) were indexed on the manufacturer's changing public feed. The respective highlights were Air Cairo, KLM and Lufthansa. Use the individual posts below alongside those feeds. Do not infer the total units delivered to a customer from a first-aircraft announcement.
- [2025 full year](https://www.eqs-news.com/news/ad-hoc/airbus-se-airbus-reports-full-year-fy-2025-results/e0e7a51d-d6b6-4524-bcf4-b77391d86946), [Q1](https://www.eqs-news.com/de/news/inside-information-ad-hoc-release/airbus-se-airbus-reports-first-quarter-q1-2026-results/20a01f0c-083d-40ad-8e3c-8368704a049a), [H1](https://www.eqs-news.com/news/ad-hoc/airbus-reports-half-year-h1-2026-results/73f3a9ba-6003-4506-900b-50bc834927d6_en) and [nine months](https://www.eqs-news.com/news/ad-hoc/airbus-reports-nine-month-9m-2026-results/4cf989b3-ec4d-4075-ad36-d5068bf7bd15_en) are issuer releases via EQS. Use commercial aircraft unit counts. Exclude monetary order intake, defence and helicopters.

## Audit and correction procedure

Run the site build and `node tests/aircraft-activity.mjs`. For a new observation, check month, period scope, gross orders, deliveries, customer count and named order or delivery separately. For a correction append the full monthly row, retain the previous row and include a later check date, source and reason in revision. A second entry on the same review date needs manual resolution. No actual historical revision is claimed. Preserve prior year-to-date editions separately before changing the pinned September analysis.

The monthly sums for Q3 equal 204 + 67 + 17 gross orders and 67 + 57 + 72 deliveries. Subtract H1 from nine months to obtain 288 gross orders, 284 net and 196 deliveries. The implied four cancellations have no assigned month. Family deliveries are 24 A220, 157 A320 Family, three A330 and 12 A350. The backlog residual equals closing backlog less opening backlog less net orders plus deliveries. Footnote 1 at H1 and nine months explains the cumulative difference of two A330s on operating leases. The quarterly residuals are arithmetic, without an inferred customer or event date.

If an update fails a control, retain the previous verified data and investigate the difference. Review the dated analysis, coverage labels and examples with each refresh. This is a local editorial build with no scheduled fetch.

## D1 · Cumulative checks and fleet milestones

Start January at zero. Add each verified month once, using its latest reviewed version. Stop on a gap. At each issuer report, check both sums if complete and start the next month from the published totals. January and February together account for 77 gross orders and 54 deliveries. April adds 28 orders and 67 deliveries to Q1, reaching 436 and 181. After April and June, the remaining Q2 balance is 379 and 81. Show that balance as arithmetic and leave May outside the monthly series.

The [nine-month statement](https://www.eqs-news.com/news/ad-hoc/airbus-reports-nine-month-9m-2026-results/4cf989b3-ec4d-4075-ad36-d5068bf7bd15_en) agrees with H1 plus the three monthly observations. Extend September with the [October and November company updates](https://uk.linkedin.com/company/airbus). Gross orders reach 1,174 + 202 + 23 = 1,399. Deliveries reach 547 + 74 + 88 = 709. Both November figures are calculations. No November backlog, net orders or unique customer totals are inferred.

- [Air India](https://www.airindia.com/in/en/newsroom/press-release/air-india-first-airbus-a350-1000-arrives-delhi-india.html) identifies VT-JRP and connects seven deliveries to the airline’s 50 A350 orders. December 9 arrival evidence cannot establish a manufacturer reporting month.
- [Lufthansa Group](https://newsroom.lufthansagroup.com/en/lufthansa-group-the-worlds-largest-airbus-customer-receives-700th-airbus-aircraft/) confirms D-AIFA by November 11. Do not increment a manufacturer total from a carrier announcement.
- [KLM’s arrival](https://news.klm.com/klms-first-airbus-a350-arrives-at-schiphol/) and [passenger flight](https://news.klm.com/klms-first-airbus-a350-flight-to-toronto/) establish separate milestones for the type. No registration match is assumed.

Review src/lib/fleetStories.ts with each edition. The two selected stories link back after the article. Keep published copy, dates and structured article text intact. Run node tests/aircraft-activity.mjs after building to exercise missing months, restart, correction propagation and both directions of navigation. Recheck rolling links and unresolved monthly dates before release.

## Customer order checks · December 14

Use the manufacturer month to place an order. Use the buyer announcement to check its scope. The dashboard divides selected units by gross orders in the same month and rounds to one decimal place. The balance is all other orders, including any other transactions by that buyer. These rows add no units to the ledger.

- [Atlas Air Worldwide](https://www.atlasairworldwide.com/2026/03/atlas-air-worldwide-places-landmark-order-for-20-airbus-a350f-aircraft/) confirms 20 firm A350Fs plus 20 options. March includes only 20 of 331, leaving 311.
- [AirAsia X](https://newsroom.airasia.com/news/airasia-x-makes-history-with-record-order-for-150-airbus-a220s) dated its announcement May 6 and posted it May 7. The 150 firm A220-300s and 150 options establish neither a manufacturer booking month nor a monthly total.
- [SAS](https://www.sasgroup.net/newsroom/press-releases/2026/sas-announces-largest-investment-in-company-history/) includes A330-300s in its plan for up to 40 widebodies. The June manufacturer statement supplies the count of 18 A330neos out of 71 gross orders, leaving 53.
- [SMBC Aviation Capital](https://smbc.aero/news/2026/smbc-aviation-capital-announces-landmark-200-aircraft-orders-airbus-and-boeing) confirms 65 A321neos and 35 A320neos. Exclude its 100 Boeing aircraft. The Airbus portion accounts for 100 of 204 July orders, leaving 104. The share uses the July total as denominator, distinct from the June-to-July increase of 133.

Recheck all four buyer statements and the three linked manufacturer months when updating. A changed buyer, model or unit count stops the build. The individual profiles and secondary summaries found for missing months could not establish direct issuer evidence. See the individual links below for September through November.

## Historical adjustment and acceptance review

The [December 6, 2022 issuer release](https://www.eqs-news.com/news/ad-hoc/airbus-no-longer-maintains-2022-commercial-aircraft-delivery-target-confirms-financial-guidance/7b84e700-3864-4cf3-ab37-e42ffb898653) gives November activity, a headline cumulative count and the adjusted count in its footnote. Keep the 68 deliveries separate from 29 orders less 14 cancellations. November closed with 7,344 aircraft on order. Two A350-900s recorded in December 2021 could not transfer to Aeroflot. The issuer reduced cumulative deliveries from 565 to 563.

The [February 16, 2023 results](https://www.eqs-news.com/news/ad-hoc/airbus-reports-full-year-fy-2022-results/22cf2887-3143-4ded-bf32-d7104da99e42_en) include that same reduction in 661 deliveries. The families sum to 53 + 516 + 32 + 60 = 661. Adding back two gives 663 before adjustment. December is the difference of 661 and 563 or of 663 and 565. Both give 98. This is a calculation from cumulative figures. Opening backlog of 7,082 plus 820 net orders less 663 equals the reported 7,239. Keep this example outside the 2026 ledger.

- D0 distinguishes activity, publication and review dates. The historical release supplies dated monthly orders, cancellations, deliveries and backlog. The current series exposes gaps and accepts a null buyer. It checks revision chronology and keeps superseded entries. No corrected 2026 release was identified. The historical example demonstrates a real issuer adjustment, distinct from a later replacement of a monthly row.
- D1 reconciles Q3 with the half-year and nine-month reports. July connects the SMBC order with the buyer’s own model breakdown. The selected delivery examples and reciprocal reporting links have separate controls. Run both aircraft test suites after building.
- Remaining evidence includes direct access checks on the dated posts, three missing monthly statements, and reuse review before publication. Retain the single verified monthly manufacturer scope and quarterly Boeing label.

## Individual Airbus statements · December 14

The X pages could not be opened directly by the web reader. Individual post IDs came from the embedded or archived Airbus statements. Dates below refer to those specific posts. Keep the second source visible. Recheck direct reader access before publishing.

- [April activity](https://x.com/Airbus/status/2052413497158316302) appeared on May 7 in the [embedded Airbus statement](https://www.aerotime.aero/articles/airbus-deliveries-orders-april-2026). It reports 28 gross orders, 67 deliveries and 39 delivery customers. [Air Canada](https://www.aircanada.com/media/a-new-era-in-customer-comfort-and-network-growth-begins-as-air-canada-receives-its-first-airbus-a321xlr/) separately confirms the first A321XLR handover in Hamburg on April 24. It does not confirm the worldwide totals.
- [July](https://x.com/Airbus/status/2085611492628468148) on [August 7](https://nitter.cf/Airbus/status/2085611492628468148) and [August](https://x.com/Airbus/status/2096987132317302864) on [September 7](https://nitter.cf/Airbus/status/2096987132317302864) match the individual Airbus Aircraft LinkedIn statements above.
- [September](https://x.com/Airbus/status/2108221229672849563) on [October 8](https://nitter.cf/Airbus/status/2108221229672849563), [October](https://x.com/Airbus/status/2118603408923844997) on [November 6](https://nitter.cf/Airbus/status/2118603408923844997) and [November](https://x.com/Airbus/status/2129979891130986978) on [December 7](https://nitter.cf/Airbus/status/2129979891130986978) match the previously captured rolling company statements. Date links identify the archived copies consulted. The company feed no longer consistently displays September.
- January, February and May searches returned Airbus text in third-party activity feeds. The figures fit the quarter balances, but the activity excerpts lack a stable, individually attributable statement link. Do not use them to populate the monthly series. No manufacturer files entered this review.

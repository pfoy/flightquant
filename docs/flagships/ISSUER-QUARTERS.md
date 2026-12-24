# Airline quarterly results

Reviewed December 14, 2026 · [Comparison](/airline-quarters/) · [Phase 1](README.md)

## D2 evidence

Eight calendar quarters from Q4 2024 through Q3 2026 for four consolidated issuers. Nine reports per issuer include the September 2024 baseline. The [Southwest 10-K/A](https://www.sec.gov/Archives/edgar/data/92380/000009238026000006/luv-20251231.htm) corrects the Exhibit 3.2 link. It changes no financial values. The 37 filing references, dates, document hashes and accession numbers are in src/data/issuerQuarters.json. No airline subsidiary figures are added to parent totals.

The latest operating statistics tables give the following checks, in US cents per available seat mile. The comparison uses full operating expense, including fuel. Delta also reports an adjusted revenue measure excluding third-party refinery sales. That measure is outside this calculation.

| Consolidated issuer and filing | CIK | Q3 2026 ASM millions | RASM | CASM |
|---|---|---:|---:|---:|
| [American Airlines Group](https://www.sec.gov/Archives/edgar/data/6201/000000620126000065/aal-20260930.htm) | 6201 | 80,680 | 20.25 | 20.10 |
| [Delta Air Lines](https://www.sec.gov/Archives/edgar/data/27904/000002790426000038/dal-20260930.htm) | 27904 | 79,288 | 25.46 | 23.63 |
| [United Airlines Holdings](https://www.sec.gov/Archives/edgar/data/100517/000010051726000186/ual-20260930.htm) | 100517 | 88,538 | 20.19 | 18.56 |
| [Southwest Airlines](https://www.sec.gov/Archives/edgar/data/92380/000009238026000107/luv-20260930.htm) | 92380 | 45,393 | 18.55 | 17.72 |

## Reconciliation

Use the SEC USD facts RevenueFromContractWithCustomerExcludingAssessedTax and OperatingIncomeLoss. Expense is CostsAndExpenses except Southwest, which reports OperatingCostsAndExpenses. Keep exact start and end dates, accession and issuer. Divide by one million. Use operating statistics tables for ASM in millions. Never sum quarterly rates or treat passenger revenue as total revenue.

Use a direct quarter for January through March, April through June and July through September. Compare against consecutive cumulative differences. For Q4, use the three months ended December in the earnings release. Independently subtract nine months from the full year for each input. American reported [54,633 million dollars in 2025](https://www.sec.gov/Archives/edgar/data/6201/000000620126000014/aal-20251231.htm) and [40,634 million through September](https://www.sec.gov/Archives/edgar/data/6201/000000620125000052/aal-20250930.htm). The difference is 13,999 million dollars. Apply the same rule to 299,411 and 224,939 million ASM to obtain 74,472 million. Revenue per ASM is 100 × 13,999 / 74,472 cents. Margin is 100 × operating income / operating revenue.

Thirteen rows have a difference of one in at least one display unit, including statement balance checks. Preserve these differences in the expandable filing notes. Stop above one. Four fourth quarters differ from subtraction. American reported $451 million in operating income for Q4 2025. Subtraction gives $452 million. The reported figure gives a 3.22% margin. Keep unavailable ratios blank.

## Fourth-quarter evidence

Use reported GAAP results and system ASM from each release. The table shows reported values minus cumulative differences in millions. American’s joint releases are archived under the airline subsidiary. Use the group statements.

| Release | Revenue | Expense | Operating income | ASM |
|---|---:|---:|---:|---:|
| [AAL 2024](https://www.sec.gov/Archives/edgar/data/4515/000000620125000006/a8kerexhibit991q4-24.htm) | 0 | 0 | 0 | 0 |
| [AAL 2025](https://www.sec.gov/Archives/edgar/data/4515/000000620126000008/a8kerexhibit991q4-25.htm) | 0 | +1 | −1 | 0 |
| [LUV 2024](https://www.sec.gov/Archives/edgar/data/92380/000009238025000007/er-12312024xerdoc.htm) | +1 | +1 | 0 | 0 |
| [LUV 2025](https://www.sec.gov/Archives/edgar/data/92380/000009238026000002/er-12312025xerdoc.htm) | 0 | 0 | 0 | 0 |
| [UAL 2024](https://www.sec.gov/Archives/edgar/data/100517/000010051725000013/ual_12312024erex991.htm) | 0 | 0 | 0 | 0 |
| [UAL 2025](https://www.sec.gov/Archives/edgar/data/100517/000010051726000014/ual_12312025erex991.htm) | 0 | 0 | +1 | 0 |
| [DAL 2024](https://ir.delta.com/news/news-details/2025/Delta-Air-Lines-Announces-December-Quarter-and-Full-Year-2024-Financial-Results/default.aspx) | 0 | 0 | 0 | +1 |
| [DAL 2025](https://ir.delta.com/news/news-details/2026/Delta-Air-Lines-Announces-December-Quarter-and-Full-Year-2025-Financial-Results/default.aspx) | 0 | 0 | 0 | 0 |

Review the four inputs in scripts/issuer_december.json against each linked release manually. The importer checks accession, filing date and Item 2.02 against SEC submissions. It does not extract the release tables.

## Reproduce this edition

1. Follow [SEC API and access guidance](https://www.sec.gov/search-filings/edgar-application-programming-interfaces). Use a declared contact and sequential requests. For each zero-padded ten-digit CIK save data.sec.gov/api/xbrl/companyfacts/CIK##########.json as TICKER.json and data.sec.gov/submissions/CIK##########.json as TICKER.sub.json in a separate working directory.
2. Save the original SEC documents at the URLs in the snapshot as TICKERYYYY-MM-DD.htm using the report end, adding a lowercase a before .htm for the amendment. Compare hashes and investigate changed bytes. The local review inputs are in /private/tmp/fq-d2 and may expire.
3. Run python3 scripts/issuer_quarters.py /private/tmp/fq-d2 > /private/tmp/fq-d2/candidate.json and compare with src/data/issuerQuarters.json. Keep previous editions. The importer retains 22 financial duration and accession combinations per issuer including comparatives. Changed financial values, new amendments and ambiguous capacity tables require manual review. Save any conflicting candidate source separately and retain the prior reviewed edition until the change is explained. Capacity uses the original filing, so check later comparative revisions manually.
4. After review run npm run build and node tests/issuer-quarters.mjs and node tests/december-results.mjs, then python3 -m unittest discover -s tests. The compiler and page are pinned to this edition. Advance dates, baseline, quarterly narrative, deep links and reviewed test values together.

Domestic reported flights cannot explain consolidated margins.

## D3 operator comparison

The review covers flights from October 2024 through September 2026. The operators are the named carriers in Table 7A of DOT’s Air Travel Consumer Report. The 24 monthly issues run from [December 2024](https://www.transportation.gov/resources/individuals/aviation-consumer-protection/december-2024-air-travel-consumer-report) through [2025](https://www.transportation.gov/resources/individuals/aviation-consumer-protection/air-travel-consumer-reports-2025) and [November 2026](https://www.transportation.gov/resources/individuals/aviation-consumer-protection/air-travel-consumer-reports-2026-0). Use the revised PDF where listed. The issue month follows the flight month by two months for this edition. The date in the URL folder can reflect a later revision.

The dated map in src/lib/operatorQuarters.ts applies only to these eight quarters. Match the company’s SEC filing for each quarter end. American Airlines Group owns American Airlines, Inc. (AA) and United Airlines Holdings owns United Airlines, Inc. (UA). Delta Air Lines, Inc. (DL) and Southwest Airlines Co. (WN) are the issuers. Check the combined report introductions for American and United, the registrant names for Delta and Southwest and the [DOT code key](https://rosap.ntl.bts.gov/view/dot/75809/dot_75809_DS1.pdf#page=50). Do not roll regional operators into a parent even when wholly owned. Financial results consolidate businesses and international operations outside the domestic reporting population.

For each month preserve total records, on-time arrivals, cancellations, diversions and their three published percentage checks in src/data/operatorReports.json. Verify each carrier against the individual operator row of Table 7, avoiding its network subtotal. All 96 pairs agreed. The 48 overlapping carrier-months from September 2025 through August 2026 also match the existing BTS snapshot for all four counts. These reports share BTS data. Agreement cannot verify individual route cells, tail delays or missing records in raw archives.

For example, American reported 254,222 domestic schedules with 175,975 on time, 3,705 cancellations and 1,288 diversions across [July](https://www.transportation.gov/sites/dot.gov/files/2026-10/September%202026%20ATCR%20revised%2010-15-2026.pdf#page=29), [August](https://www.transportation.gov/sites/dot.gov/files/2026-10/October%202026%20ATCR%20revised%2010-22-2026.pdf#page=29) and [September](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=33) 2026. Divide 175,975 by 254,222 for 69.22% on time across all schedules. Removing cancellations and diversions gives 249,229 completions and 70.61% on time. Compare against the same basis a year earlier. The all-flight share increased while the completed-flight share decreased.

Run node tests/operator-quarters.mjs after building. Review the dated links, regulatory scope, month order, overlap window and company assignments again before expanding. On mismatches keep the previous edition, identify the report version and document corrections before replacing any counts. Never fill gaps from network totals, interpolate a missing month or extrapolate the ownership interval.

### Repeat the source audit

Save each linked DOT report outside the repository by flight month, such as 2026-09.pdf. With Poppler installed, run `python3 -B scripts/check_operator_reports.py DIRECTORY`. For a page already extracted to text use 2026-09.txt and add `--text`. Keep the Table 7A title, month and individual carrier rows on separate lines. The December 14 audit used text extracts from all 24 primary reports. All 672 numeric fields agreed. The overlap check reconciled 192 counts against the BTS tracker. Confirm the [operator codes in the August 2026 appendix](https://www.transportation.gov/sites/dot.gov/files/2026-10/August%202026%20ATCR.pdf#page=39) before interpreting the results.

If a PDF layout changes, inspect the printed table and retain the prior reviewed figures until the discrepancy is explained. The audit never rewrites the snapshot.

## P2.31 · Twelve-month dashboard

Rechecked the annual operating statements and capacity tables on December 18, 2026. Values are in millions of seat miles and millions of US dollars. The difference column uses the sum of reported quarters less the filed calendar year. Only 2025 has all four quarters in this edition.

| Original 2025 filing | ASM | Revenue | Expense | Operating income | Nonzero differences |
|---|---:|---:|---:|---:|---|
| [American](https://www.sec.gov/Archives/edgar/data/6201/000000620126000014/aal-20251231.htm) | 299,411 | 54,633 | 53,166 | 1,467 | ASM +1 |
| [Delta](https://www.sec.gov/Archives/edgar/data/27904/000002790426000013/dal-20251231.htm) | 298,045 | 63,364 | 57,542 | 5,822 | ASM +1 |
| [United](https://www.sec.gov/Archives/edgar/data/100517/000010051726000023/ual-20251231.htm) | 330,284 | 59,070 | 54,356 | 4,713 | Revenue +1, expense +1 |
| [Southwest](https://www.sec.gov/Archives/edgar/data/92380/000009238026000004/luv-20251231.htm) | 180,046 | 28,063 | 27,635 | 428 | ASM +1 |

Retain Southwest’s [February 6 amendment](https://www.sec.gov/Archives/edgar/data/92380/000009238026000006/luv-20251231.htm) alongside the February 5 original. Its explanatory note corrects a hyperlink to Exhibit 3.2. The dashboard rejects an absent or unreviewed amendment. No financial figures were replaced.

For each period from October through September sum reported December results and the next three quarters. Cross-check expense and capacity against the December release plus the next September year-to-date figures. Divide total expense times 100 by total ASM for cents per seat mile. Compute capacity change against the earlier period. Suppress unit costs when any quarter lacks capacity. The four-quarter totals can differ from annual or cumulative disclosures due to rounding.

Reopened all 24 PDF links in operatorReports.json and compared each named operator’s Table 7A row. All 672 numeric fields agreed. Sum on-time arrivals and cancellations separately over each 12-month window and divide each by total scheduled domestic flights. Regional partners, network subtotals and international flights are excluded. Compare rates in percentage points before rounding. This check uses the reviewed quarterly extracts and does not establish a causal connection between domestic outcomes and consolidated costs.

After building run `node tests/airline-dashboard.mjs` and `node tests/browser/airline-dashboard.cjs` with Playwright available. The static view includes all airlines. The filter keeps a common chart scale.

### Rolling reconciliation · December 18, 2026

For each September window, link three original reports. Subtract the prior September year-to-date results from the prior 10-K, then add the current September year-to-date results. The 20 distinct original filings cover September 2024, December 2024, September 2025, December 2025 and September 2026 for each company. The web reader located revenue, operating expense, operating income and ASM in the relevant statement or operating statistics rows of all 20. The [Southwest amendment](https://www.sec.gov/Archives/edgar/data/92380/000009238026000006/luv-20251231.htm) remains separate. These checks cover the dated edition. The SEC Company Facts and DOT PDF downloads returned 403, so this pass used the original documents through the web reader. No source bytes were replaced.

The display uses quarter sums. For example, American’s rolling expense through September 2026 sums to $60,010 million. The [2025 full year](https://www.sec.gov/Archives/edgar/data/6201/000000620126000014/aal-20251231.htm) less [September 2025 year to date](https://www.sec.gov/Archives/edgar/data/6201/000000620125000052/aal-20250930.htm) plus [September 2026 year to date](https://www.sec.gov/Archives/edgar/data/6201/000000620126000065/aal-20260930.htm) gives $60,008 million. The two-million difference equals the sum of the signed quarterly differences. Preserve both values. Each underlying quarterly check still has a maximum difference of one in the reported units. All 32 rolling checks must reconcile to their underlying differences. Missing capacity suppresses dependent ratios.

Run `node tests/annual-comparison.mjs` after building. Verify all 12 dated DOT links per window, pooled counts, statement inputs and signed gaps. Consolidated results include the entire company. DOT results count the named domestic operating airline. Do not assign a financial effect to any flight outcome.

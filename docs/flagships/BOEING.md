# Boeing Commercial Airplanes · September 2026 edition

Reviewed December 14, 2026 for the [aircraft tracker](/aircraft/#boeing). The Boeing series uses individual facts from the issuer's public SEC disclosures. It does not import manufacturer dashboards or redistribute spreadsheets. Monthly exports from the two views linked on [Boeing Commercial](https://www.boeing.com/commercial#orders-deliveries) returned 404 during this check. Do not spread quarterly figures over months.

| Activity period | Earnings release in Form 8-K, Exhibit 99.1 | Form 10-Q, Commercial Airplanes section |
| --- | --- | --- |
| January–March | [April 22](https://www.sec.gov/Archives/edgar/data/12927/000162828026026391/a202603mar318kprex991.htm) | [March 31](https://www.sec.gov/Archives/edgar/data/12927/000162828026026458/ba-20260331.htm) |
| April–June | [July 28](https://www.sec.gov/Archives/edgar/data/12927/000162828026049929/a202606jun308kprex991.htm) | [June 30](https://www.sec.gov/Archives/edgar/data/12927/000162828026050038/ba-20260630.htm) |
| July–September | [October 27](https://www.sec.gov/Archives/edgar/data/12927/000162828026067411/a202609sep308kprex991.htm) | [September 30](https://www.sec.gov/Archives/edgar/data/12927/000162828026067508/ba-20260930.htm) |

## Reproduce the figures

1. Read the Commercial Airplanes section of each earnings release. Record the quarterly net order count, quarterly delivery count and year-to-date deliveries. Use the date on the release separately from the period end. The links preserve SEC accession numbers.
2. In each Form 10-Q, find the table beginning with commercial airplane deliveries. Match the four program counts to the quarterly total. Independently compare the running sum for each program against the first three, six and nine months in the filings. Parentheses identify a subset of deliveries between Boeing businesses. Do not add them to the reported total.
3. September gives 367 + 26 + 20 + 62 = 475 deliveries. The 737 and 767 include four and fifteen internal transfers respectively. Subtracting these leaves 456. This calculation makes no claim about how many entered passenger service. The 737 decline from 129 to 124 accounts for half of the 10-aircraft reduction from Q2 to Q3.
4. Read the segment backlog discussion in each filing. Record the closing balance and cumulative cancellation amount in millions of US dollars. These are different from unit counts and from the company-wide backlog. The September disclosure describes a separate net accounting reduction of $1,886 million. Never divide these values by an assumed aircraft price.
5. The [December 1 announcement](https://boeing.mediaroom.com/2026-12-01-Boeing-Announces-New-Orders-for-Eight-777-and-Eight-777-8-Freighters) names FedEx and two freighter variants. It supplies no handover evidence. Keep it linked to reporting outside the quarterly arithmetic.

Run the site build, then `node tests/boeing-quarterly.mjs` and `node tests/aircraft-activity.mjs`. Compare new filings against each prior cumulative row before updating. If a number changes, retain the previous edition and accession, document the affected program and period, and recheck all subsequent comparisons. The current three-quarter review deliberately stops on unexpected periods. No restatement is assumed.

## Firm orders by program

Read the five program columns in the Commercial Airplanes firm orders table in each linked 10-Q. The December 31, 2025 comparatives match in all three filings. Each program’s cumulative firm orders include prior deliveries and aircraft still on order. Subtract the preceding balance to obtain the change in cumulative orders. Add that change to opening undelivered units, then subtract closing undelivered units. Check the resulting deliveries against the separate program delivery table. The 777X calculation gives zero in all three quarters. Preserve the separate 777 and 777X series. Exclude the parenthetical customer financing subset from additional counts.

The five changes sum to 140, 246 and 300, matching the quarterly earnings releases. Across nine months, 6,130 opening units plus 686 net orders less 475 deliveries gives 6,341 undelivered units. In Q3 the 737 gained 264 net orders, the 767 was unchanged, the 777 gained two, the 777X declined by 21 and the 787 gained 55. A negative net change cannot identify gross cancellations or their customers. The count includes certain military derivatives. It does not measure passenger fleet growth.

[Delta’s 787 disclosure](https://news.delta.com/mediakit/boeing-787-10) distinguishes 30 ordered aircraft from 30 options and places expected first deliveries in 2031. Boeing’s Q1 results identify the 30 orders. No Delta delivery was assigned to that quarter. The December 14 review found no independently verified monthly Boeing series in the public releases reviewed. Retain the quarterly label.

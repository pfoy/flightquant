# Disruption decision review · December 14, 2026

This review covers scheduled passenger flights. Keep the date of disruption, the date a rule applies and the date a source was reviewed separate. A regulator or operator must resolve disputed causes, replacement flights, multi-ticket trips and overlapping payments. Check plan terms in force at the time of travel. These are decision aids, not claim determinations.

## US ticket refunds

The [August 2024 DOT amendment, page 5](https://public-inspection.federalregister.gov/2024-17602.pdf#page=5) distinguishes provisions effective May 16 from the remaining October 28, 2024 compliance requirements. For the transition period, retain direct airline cancellations under [49 USC 42305](https://uscode.house.gov/us/usc/119-120/t49/s42305/). The statute also covers qualifying later arrivals. Use distinct schedule inputs. For the transition period refer earlier departures alone and agent payments to review. Use the full current methodology from October 28. [14 CFR Part 260](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-260) was current through December 10 when checked. Sections 260.2 and 260.6–7 control the following tests.

- Use the original and revised schedules at the journey endpoints. Earlier departure and later arrival are different inputs from actual arrival. Domestic 179 and 180 minutes and international 359 and 360 minutes must straddle the thresholds. A cancellation is independent of the clock.
- Different origin or destination, added connection and involuntary downgrade are separate triggers. For a passenger with a disability, also check a changed connection airport and loss of a needed aircraft feature. Review notification and same-reservation companions under section 260.6(b).
- Distinguish declining alternatives, no offer after cancellation, silence, flying, accepting a new itinerary and affirmatively accepting a substitute payment. A credit sent without consent does not prove acceptance. The refund clock depends on the applicable event in section 260.6(a)(2).
- [DOT consumer guidance](https://www.transportation.gov/individuals/aviation-consumer-protection/refunds) distinguishes the airfare merchant from the airline responsible for ancillary services. If the traveler flew in a lower cabin, check the fare difference separately. Never promise the full fare for a completed trip.

## European and UK coverage

- [Your Europe](https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm) covers the operating airline, territories, earlier benefits, notice, care and compensation. Assess EU departure independently of the operator. Check the operator on inbound flights. Review special territories and associated states separately. [Regulation (EU) 2026/2202](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex%3A32026R2202) applies from October 23, 2027. Recheck before extending coverage to that date.
- The consumer page lists 3,000 km in one care example. Use the 3,500 km boundary in [Article 6 as reproduced by the Court, paragraph 7](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62010CJ0294). Intra-EU trips above 1,500 km remain in the middle tier. Keep the departure wait for assistance distinct from the final arrival delay for payment.
- The [CAA copy of UK261](https://www.caa.co.uk/media/wbanxved/261-2004.pdf) gives the December 14, 2023 amendments. Article 3 covers UK departures, UK arrivals on UK or Community carriers and qualifying EU arrivals on UK carriers. Check prior foreign remedies. Articles 6 and 7 include the exact three-hour threshold and the 1,500 km boundary. Check [CAA delay guidance](https://www.caa.co.uk/passengers-and-public/resolving-travel-problems/delays-and-cancellations/delays/) at exactly four hours long haul. Keep rerouting reductions separate.
- For cancellations, ask about notice and the replacement timetable. [CAA cancellation guidance](https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/cancellations/) and Your Europe describe exceptions. A weather label alone does not establish an unavoidable extraordinary event.

## What to ask at the gate

The [DOT dashboard](https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard) linked to the plans below. The direct HTML download returned 403. The [official text alternative](https://www.transportation.gov/resources/individuals/aviation-consumer-protection/airline-cancellation-delay-dashboard-html) allowed a separate cross-check of five commitments for both delays and cancellations across nine airlines. Its December 2024 date matters. Recheck the current plan for each trip. The six summaries use the carriers’ own readable terms. Never infer a denial from an absent entry.

| Service plan | Distinction to preserve |
| --- | --- |
| [Allegiant](https://www.allegiantair.com/customer-service-plan) | Ask for a meal after a qualifying delay. Check the scheduled departure after cancellation. Save reasonable overnight expenses. |
| [American](https://www.aa.com/i18n/customer-service/support/customer-service-plan.jsp) | Request the credit. Confirm home city, approved hotel availability and transport. |
| [Delta](https://www.delta.com/us/en/legal/customer-commitment) | Use time past scheduled departure. Check location and contracted hotel availability before self-booking. |
| [Frontier](https://www.flyfrontier.com/legal/customer-service-plan?mobile=true) | Check replacement departure on Frontier after cancellation. No hotel inference. |
| [JetBlue](https://www.jetblue.com/legal/customer-service-plan) | Check arrival delay. Preserve the ten-day receipt submission condition for eligible hotel and transport costs. |
| [Southwest, page 3](https://www.southwest.com/assets/pdfs/corporate-commitments/customer-service-plan.pdf?clk=7396032) | Request vouchers at the airport. Verify unplanned overnight, local residence and same-day service conditions. |

Recheck each service plan when dates, terms or links change. The United page required JavaScript and the Alaska and Hawaiian pages exposed navigation without sufficient plan language. Keep those carriers on the official dashboard path pending direct verification.

## C3 record and checkpoint C

The [local worksheet](/calculators/flight-delay-compensation/#trip-record) is separate from the decision form. There is no automatic transfer of the form answers. Each event records a calendar date, wall time and clock choice. Preserve the local date at each end of an overnight trip. The worksheet never subtracts wall times or infers eligibility. Expenses total separately in USD, EUR, GBP and CAD using integer cents. Other currencies belong on the original receipts. A recorded cost carries no promise of payment.

The printable version includes only the worksheet when using its print button. The general browser print command can include the whole page. No file input, passenger field or booking code is needed. The worksheet has no form submission, analytics calls, URL state or persistent storage. Clearing asks for confirmation. Leaving the page clears the worksheet. Printed and saved copies remain under the reader’s control.

After a build, run the following from the repository root.

    node tests/passenger-rights.mjs
    node tests/carrier-care.mjs
    node tests/disruption-record.mjs
    node tests/travel-windows.mjs

The automated record check runs compiled code against the rendered fields with a simulated DOM and print action. It covers mixed currencies, malformed amounts, additional receipts, dates crossing midnight, check marks, canceling a clear and clearing on exit. The airline table is checked against nine DOT text rows per disruption type. Recheck actual print preview, page breaks with extra receipts, narrow screens, keyboard navigation, disabled scripts, back navigation and network behavior in a connected browser. Review the results with a traveler. M4 also needs a measured holiday return sample under the [TSA measurement definition](TSA.md#holiday-return-visits).

## US refund clock review

On December 14 the [eCFR rule](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-260/section-260.6) displayed Title 14 through December 10. For direct airline charges under the full rule from October 28, 2024, distinguish the events in paragraph (a)(2). Use the [prompt refund definition](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-260/section-260.2) and [DOT consumer examples](https://www.transportation.gov/individuals/aviation-consumer-protection/refunds). Credit cards have seven business days. Debit cards and other methods have 20 calendar days.

- For cancellation without an offer, use cancellation. For explicit rejection, use rejection.
- When the only offer is a changed or replacement flight, verify that it departed without the traveler. For an unanswered substitute payment offer alone, use the original scheduled departure date after cancellation or the day the changed flight departed.
- Keep a pending decision, mixed offers and missing evidence out of the timing calculation. Send ticket-agent payments to the merchant check. Keep disability notification and companions under paragraph (b) separate. Never collect payment details or calculate a calendar deadline from an assumed holiday schedule.

Reopened the six linked carrier plans and DOT’s [meal](https://www.transportation.gov/airconsumer/airline-customer-service-dashboard/meal-or-meal-cashvoucher-when-flight-delay-results) and [hotel](https://www.transportation.gov/airconsumer/airline-customer-service-dashboard/complimentary-hotel-accommodations-any-passenger-0) delay tables. JetBlue continues to distinguish the arrival delay for care and the 10-day receipt condition from departure-based benefits. No expansion of the six plan summaries. The calculator links to the refund rule and airline conditions separately.

## Cancellation notice review

On December 14, 2026, checked [EU cancellation guidance](https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm), [the Court’s reading of Article 5(1)(c)(i)](https://eur-lex.europa.eu/legal-content/en/TXT/?uri=CELEX%3A62022CJ0238) and [the CAA’s retained text, Article 5](https://www.caa.co.uk/media/wbanxved/261-2004.pdf). Use the original scheduled departure to judge notice. Save evidence of when the passenger was informed.

| Notice | Maximum minutes early at departure | Minutes late at final arrival |
| --- | ---: | ---: |
| At least 14 days | Notice alone generally excludes fixed cancellation compensation | No schedule comparison |
| At least 7 and under 14 days | 120 inclusive | Under 240 |
| Under 7 days | 60 inclusive | Under 120 |

Compare both times from one offer. Preserve the actual outcome separately if a replacement flight was delayed. Blank, malformed or mixed evidence requires individual review. Missing either limit does not establish a payment. Check cause and reasonable measures separately. Retain the reimbursement and care paths independently of the timing result.

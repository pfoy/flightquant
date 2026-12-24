# Where FlightQuant can help before booking

December 15, 2026 · [Sprint plan](PHASE2.md) · [Product desk](README.md)

**Start with a decision travelers already face.** A traveler in Chicago has two acceptable airports. Is the stronger annual result consistent from month to month? Can a morning departure change the picture? Would the preference hold if the traveler cares more about cancellations? Let readers inspect each answer, save their comparison and learn when new evidence changes it.

## A test with real data

For September 2025 through August 2026, Midway led O’Hare in seven months. Across the year, O’Hare recorded 257,625 on-time departures among 363,008 scheduled (70.97%). Midway recorded 51,296 among 73,750 (69.55%). Five monthly leads were enough for O’Hare to finish ahead overall. A count of monthly leads ignores the size of each lead. The pooled rate also weights each airport’s months by scheduled volume. Neither measure establishes which flight to book.

[Compare Chicago](/on-time/?from=ORD&vs=MDW&month=year). In the 30-airport snapshot, 345 of 435 unordered pairs had each airport ahead at least once. Twelve pairs had opposite leaders on the two measures. In 33 pairs the airports led in the same number of months. The 435 include distant airports that few travelers could substitute for each other. These are comparison tests, not estimates of consumer demand.

Run `node docs/flagships/audit-airport-pairs.mjs` from the repository root. This independent calculation uses the displayed two-decimal shares, keeps ties and checks the 360 monthly counts and rounded shares against [DOT Table 5 transcriptions](../../src/data/departureChecks.json). [Monthly sources](../../src/data/operatorReports.json) include the [August report](https://www.transportation.gov/sites/dot.gov/files/2026-10/October%202026%20ATCR%20revised%2010-22-2026.pdf#page=21). DOT prints one decimal. The finer precision comes from the existing local BTS counts. The two tables share a reporting system. Raw archive verification remains open.

## Competitive research

First-party documentation and public product pages reviewed December 15. This was a feature review. No paid accounts, speed tests or accuracy benchmarks were used. A vendor description establishes its advertised capability only. The linked products are references, never data inputs.

| Product and primary evidence | What a reader can already do | Decision for FlightQuant |
|---|---|---|
| [FlightAware](https://support.flightaware.com/hc/en-us/articles/30995945415319-How-Do-I-Set-Up-Flight-Alerts) | Receive event alerts for departures, arrivals and changes in status. Basic accounts allow five active alerts. | Separate time-sensitive flight status from changes in historical reliability. Send the former to the operating airline. |
| [Flightradar24](https://www.flightradar24.com/premium?feature=Alerts) | Explore a map with filters and alerts. Airport flight history and advanced filtering depend on plan. | Keep historical comparisons and the equivalent accessible table free. Label every layer by observation period. |
| [Cirium](https://assets.fta.cirium.com/wp-content/uploads/2025/07/09093952/June-2025-Airlines-and-Airports-Monthly-OTP-Report-prmc.pdf#page=27) | Read monthly airline and airport performance reports with completion and punctuality definitions. | Publish population, exclusions and counts next to a rate. Explain why carrier and airport rankings can differ. |
| [FlightStats](https://developer.flightstats.com/api-docs/ratings/v1) | Its developer API supports flight-number and directional route queries with percentages and stars. | Preserve selection by number and leg. Show the underlying distribution and let passengers choose the outcome. API documentation does not establish free API access. |
| [Flighty](https://flighty.com/help/delay-predictions) and [plan details](https://flighty.com/help/complimentary-flighty-pro-flight) | Pro predictions use the incoming aircraft and aviation authority information. | Benchmark booking-time risk separately. A current aircraft prediction needs an independent timely source. |
| [DelayHistory](https://delayhistory.com/) and [flight lookup](https://delayhistory.com/flights) | Compare US flight histories with sample sizes and distinguish multiple legs for a flight number. | Make ambiguity explicit. Test whether a result changes after aligning months or removing one unusually disruptive month. |
| [OnTimeScore](https://ontimescore.com/open-data/) | Download historical airport, airline, route and flight summaries as CSV. | Include the selected dates, counts, exclusions, source edition and formula in a reproducible download. |
| [FlightsFrom](https://www.flightsfrom.com/map) | Filter routes by airport, aircraft, dates and flight times. | Use directional maps to explore observed historical service. Link to authoritative schedules before travel. |
| [Google Flights](https://support.google.com/travel/answer/6235879?hl=en-GR) | Track fares for dates, routes and flights with price-change notifications. | Keep ticket shopping separate. Explore historical itinerary fares only if the underlying samples support the comparison. |

## Three decisions from the research

1. **Keep the answer understandable without an account.** Start with scheduled departures, cancellations and delay severity. Offer the completed-flight denominator alongside the scheduled one. Explain when the two imply different choices.
2. **Require evidence at the level of the question.** The [BTS reporting table](https://transtats.bts.gov/TableInfo.asp?QO_fu146_anzr=b0-gvzr&V0s1_b0yB=D&gnoyr_VQ=FGJ) describes monthly domestic nonstop operations. [DOT Table 4](https://www.transportation.gov/sites/dot.gov/files/2026-11/November%202026%20ATCR%2011-19-2026.pdf#page=22) gives September 2026 departure shares of 85.7% at MDW and 86.7% at ORD for 06:00–06:59 local. It provides no hourly sample sizes. Show the printed values with that warning. Never infer route punctuality or combine hours by averaging those percentages.
3. **Earn repeat visits through meaningful changes.** Retain a reader’s selected baseline and distinguish a source correction from another month of service. For disruptions, follow the [FAA’s airport-status guidance](https://www.fly.faa.gov/fly/flyfaa/plaintext.html) and preserve airline handoffs. Test whether readers can find these distinctions unaided before adding outbound alerts.

The hypothesis is that transparent comparisons help travelers choose and return. Test it with observed tasks and consented return measurements. Neither feature inventories nor automated checks prove this hypothesis.

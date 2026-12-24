# First build brief · Airport reliability

[Plan](README.md) · [Research](RESEARCH.md) · [Open the standalone pilot](airports.html)

## A0 · What can we actually tell a departing passenger?

Inspect scripts/fetch_data.py, src/lib/airports.ts, src/pages/airports/[code].astro, airport index, homepage, metadata, FAQ and shared components. Preserve the existing distinction between broad closures, restricted access and delay programs. Inspect actual FAA source update and METAR observation fields before designing freshness tests.

1. Add a pure status helper with an injected UTC clock, independent feeds, observed time, fetched time, location coverage, parse health and typed events. Reject invalid or future times. A recent fetch cannot make an old observation current. Preserve last known good data on failure with an explicit stale label.
2. Choose a freshness threshold for each source after measuring cadence. Until verified use dated snapshot copy everywhere. Render source time in UTC and optionally airport local time. Re-evaluate on client load, after time passes and on tab resume. Static HTML and metadata must remain accurate indefinitely without JavaScript. Never infer clear weather from missing METAR.
3. Use “No FAA delay program listed at [time]” only for covered, valid observations. Otherwise display “Status unavailable” or “Last report [time]”. Show notices separately with scope. Do not turn a restricted closure into an airport shutdown. Link official airport conditions and airline flight status. No countdown to a guaranteed reopening.
4. Test empty, missing, expired, future, malformed, mixed-age, partial restriction, full closure and simultaneous event cases. Confirm expired cached HTML, a failed fetch and an inactive tab do not show a live all-clear. Verify ATL plus one affected and one unavailable case using fixtures. Never overwrite concurrent data refreshes.

## A1 · Reproduce the comparison

From the FlightQuant root run these commands. The first is read-only. The second explicitly regenerates the local preview only when desired.

    node docs/flagships/test-pilot.mjs
    node docs/flagships/airport-pilot.mjs > docs/flagships/airports.html

Open the HTML directly. It embeds the local snapshot, runs offline and makes no service calls. The Node suite exercises the inline script with a simulated DOM, four preset pairs, duplicate selections, 30 airports × 13 period choices, weighted totals and bad inputs. Browser layout, keyboard, screen reader and production behavior still need verification. Regenerate after source changes and compare against a temporary render before accepting updated figures.

### Chicago worked example

BTS reporting-carrier departures, September 2025 through August 2026. A departure exactly 15 minutes late belongs in the late group.

| Measure | ORD | MDW |
|---|---:|---:|
| Scheduled | 363,008 | 73,750 |
| On time | 257,625 | 51,296 |
| Departed late | 95,211 | 21,333 |
| Cancelled | 10,172 | 1,121 |
| On time / scheduled | 70.97% | 69.55% |
| On time / measured departures | 73.02% | 70.63% |
| Cancelled / scheduled | 2.80% | 1.52% |
| Mean minutes late among late departures | 81.4 | 53.4 |

Pool counts before division. ORD's late minutes total 7,747,058 across 95,211 late departures. MDW's total 1,139,923 across 21,333. O’Hare led on departure punctuality. Midway had a smaller cancellation share and shorter delays among late departures. The aggregate cannot isolate route, carrier, weather or time-of-day mix. An on-time departure can still divert. No single score or flight prediction.

### Production integration

- Move pure calculation into a typed helper alongside src/lib/ontime.ts, separate from the Node file reader. Validate each period, use the most recent 12 consecutive months and preserve unknown counts. The pilot fails closed on incomplete input. Production should isolate affected cells and state missing coverage. Reject zero denominators and never average monthly percentages.
- Keep /on-time/ as the canonical hub. Render a useful initial comparison and source links on the server. Add city presets, complete airport names, reversible selections, accessible labels, single-month and full-period choices, sample sizes, monthly history and a share link. Avoid indexing arbitrary query permutations. Distinguish departure and arrival measures on every surface.
- Join existing profiles by verified airport code. Display historical sample dates next to the comparison. Keep current FAA notices in a distinct section. No automatic creation of profile pages for the 15 additional airports. Test the latest top-30 membership changing.
- Stage a monthly refresh outside tracked files. Verify archive integrity, schema, calendar continuity, carrier totals, raw counts and revision diff. Publish only validated data with the previous snapshot available for rollback. Record sample month, retrieval date and code version.
- Before accepting production work run npm run build, python3 scripts/check_facts.py, python3 pipeline/evergreen/check_deep.py and the evergreen duplication checks. Check 320px and desktop, keyboard, no scripts, bad parameters, rendered metadata, canonical and source links. Leave publishing to the owner. Update the roadmap with evidence and the next open step.

## P2.23 · FAA report history

Replay the [original XML](faa-samples/) with `python3 -m unittest discover -s tests -p test_record_faa.py`. The test verifies the parsed rows, retrieval times and file hashes against the saved samples. After building, run `node tests/faa-history.mjs` and, with Playwright available, `node tests/browser/faa-history.cjs`.

Compare exact rows including reason, scope, delay, trend and listed end. Preserve multiplicity in differences and group identical entries in the latest list. A changed restriction appears on both sides. No stable program ID links the two rows. First seen uses retrieval time in the current run of matching samples. An unchanged sample cannot establish what happened between observations.

Skip comparisons across recorded failures, invalid clocks, missing airport coverage or a retrieval at or beyond the prior FAA update’s five-minute display cutoff. A duplicate update cannot extend freshness or repair a gap. The cutoff is a conservative FlightQuant policy. Unlogged missed polls within that interval cannot be detected from these files. The archive is independent of the current board refresh.

The collection timeline shows up to 12 accepted updates with source and retrieval times. The first update after an interruption establishes a new baseline. Revisions and appearances compare only consecutive eligible samples. Two December 17 samples from the [FAA feed](https://nasstatus.faa.gov/api/airport-status-information) provide a real gap test after the December 14 sequence.

The manual recorder retains each new XML under docs/flagships/faa-samples using the UTC source update for the filename. A conflicting file blocks the update. A racing or interrupted write can leave an unreferenced file. Review it against the JSON history before retrying. Only indexed samples appear in the timeline. For a local replay use the original retrieval timestamp from the index. A checkout can change file modification times.

## P2.24 · Disruption board

The airport index groups FAA listings by scope. Each count links to the first matching row for that airport in the group. One airport can appear in multiple groups. Counts describe listings, never affected flights. The five-minute cutoff runs from the FAA source time. The 90-minute weather policy is independent. The browser checks the earliest cutoff and rechecks on focus, visibility changes and page restoration. A suspended browser can delay timers. Static HTML retains dated labels.

Run `python3 tests/render_status.py` from the root. This copies the site into a temporary directory, exercises expired, failed and missing data, then sends the December 14 15:45:14 and 15:46:08 UTC XML through the production FAA collector using archived retrieval times. A deliberately truncated response between those runs tests last-good retention. This offline rehearsal does not measure network uptime. After building, run `node tests/status.mjs` and `node tests/browser/disruption-board.cjs` with Playwright available. The browser check uses a controlled clock and a healthy saved snapshot retrieved within the display window.

### Isolated network rehearsal

Run `python3 -B scripts/rehearse_board.py /private/tmp/flightquant-board` for one manual rehearsal. It prints a unique directory, saves the decoded responses and their hashes there, then checks the site's collectors through a simulated outage and independent recovery. Run `node scripts/check_board_rehearsal.mjs RUN_DIRECTORY` with that directory to exercise the board’s source clocks and expiry boundaries. Keep the directory separate from product data. The interruption is synthetic.

On December 17 the [FAA](https://nasstatus.faa.gov/api/airport-status-information) update was 10:04:46 UTC. The initial fetch and recovery at 10:05:09 and 10:05:10 returned identical source content. The [NOAA METAR feed](https://aviationweather.gov/data/metar/) also repeated all 15 station observation times. Successful retrieval does not advance those clocks. Preserve the dated snapshot until separate monitoring demonstrates cadence.

Use `node tests/hub-notices.mjs` and `node tests/checkpoint-a.mjs` after building. Weather age filters only the station observation. A hub with multiple FAA listings can match several categories. Each listing links to its own FAA row. Some FAA notices apply only to specific aircraft.

## P2.25 · Traveler next steps

The board and profiles link to flight help even when there are no listings. Only the traveler can identify the operator and confirm the status of each leg. No notice preselects a cause or outcome. The links use fixed destinations and suppress the referrer.

On December 17 the web reader identified the flight status destinations for [American](https://www.aa.com/travelInformation/flights/status), [Delta](https://www.delta.com/flightstatus/search), [Frontier](https://www.flyfrontier.com/travel/my-trips/flight-status), [JetBlue](https://www.jetblue.com/help/flight-status) and [Southwest](https://www.southwest.com/air/flight-status/). [United](https://www.united.com/en/us/flightstatus) served a JavaScript requirement. Retained the existing link with an app or airport desk fallback. No flight searches submitted. The [DOT dashboard](https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard) covers airline commitments for controllable disruptions. Use [DOT refunds](https://www.transportation.gov/individuals/aviation-consumer-protection/refunds) for questions about accepting alternatives and who collected payment.

After building, run `node tests/traveler-help.mjs` and `node tests/browser/traveler-help.cjs` with Playwright, Chrome and pdftotext available. The offline browser test substitutes PDF generation for the system print dialog. Check both ordinary and dedicated printing, then repeat ordinary printing after the print event. Browser headers, saved PDFs and physical copies are outside the site's control.

### Airline plans and print checks · December 17

The help panel also links to the nine service plans and regulator references. Followed all nine airline links from the [DOT dashboard](https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard). United returned a JavaScript prompt. This confirms the handoff only. The existing dated commitment table and December 14 legal review window remain unchanged. Checked [DOT refunds](https://www.transportation.gov/individuals/aviation-consumer-protection/refunds), [Your Europe](https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm) and the CAA destinations for [delays](https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/delays/) and [cancellations](https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/cancellations/). Use the direct CAA paths.

Run `node tests/browser/airline-plans.cjs` with the same dependencies as traveler-help. It uses the December 14 snapshot and a fixed clock for Orlando, checks combined hub filters across four widths, then exercises the nine plan links, a direct purchase cancellation and separate tickets. The PDF test uses synthetic dates and costs and repeats ordinary printing after dedicated printing. No airline search or claim is submitted.

## P2.26 · Airport map

On December 17, 2026, matched 15 of 15 US METAR stations from the [NOAA station information API](https://aviationweather.gov/api/data/stationinfo?ids=KATL,KDFW,KDEN,KORD,KLAX,KJFK,KLGA,KEWR,KLAS,KMCO,KMIA,KCLT,KSEA,KSFO,KBOS&format=json) to APT_BASE.csv in the [November 26 FAA NASR release](https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/2026-11-26/). Joined IATA to ARPT_ID and checked ICAO and state. A difference greater than 0.05 degrees on either axis stops the build of the geometry for manual review. This is a local mismatch check. Station and airport coordinates can differ. Plot FAA reference points, retaining NOAA station observations as weather evidence. The map is unsuitable for navigation.

Use only factual coordinates and identifiers from these federal sources. See [US government works](https://www.law.cornell.edu/uscode/text/17/105) and the [NWS data notice](https://beta.weather.gov/disclaimer/). The 48 contiguous states and DC use modified [public domain Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 1:110m boundaries. No hosted map tiles or runtime geolocation. The spherical Albers projection and label leaders are for orientation. Closely spaced airports can share pixels at national scale.

Download the [state GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_1_states_provinces.geojson) and [NASR CSV ZIP](https://nfdc.faa.gov/webContent/28DaySub/extra/26_Nov_2026_CSV.zip) outside the site. From the project root run the following command using those local paths.

    python3 scripts/project_hubs.py docs/flagships/map-stations.json states.json nasr.zip | cmp - src/data/hubMap.json

The script checks all three source digests. Review any changed file before replacing a digest. The GitHub default branch can change. Check new boundaries, code matches, point placement and label spacing before regenerating. Recheck the generated hash in tests/hub-map.mjs.

After building, run `node tests/hub-map.mjs`, `python3 tests/render_status.py` and `node tests/browser/hub-map.cjs` with Playwright available. Counts refer to listings, including multiple notices for one airport. A failed refresh retains available rows with a warning. Without JavaScript each airport links directly to the corresponding dated table row. Small screens scroll the map horizontally.

### Airport reference point cross-check

On December 17, the [NOAA Aviation Weather Center airport endpoint](https://aviationweather.gov/api/data/airport?ids=KATL,KBOS,KCLT,KDEN,KDFW,KEWR,KJFK,KLAS,KLAX,KLGA,KMCO,KMIA,KORD,KSEA,KSFO&format=json) returned 15 US records marked FAA and ARP. The [API guide](https://aviationweather.gov/data/api/) distinguishes airport information from station data. See the [NWS public data notice](https://www.weather.gov/index.php/disclaimer). The airport response SHA-256 was `526960cc87aaf93eb1519b74a964d38381ebfc9d2eac7efccf4150ca5dc8a586`. The [reviewed extract](map-reference-points.json) keeps only identifiers, provenance and coordinates.

Run `python3 -B -m unittest discover -s tests -p test_hub_coordinates.py` from the project root. For every hub, match the station identity and state, then project the airport reference coordinates using the existing Albers transform and compare both axes with the NASR layer at one decimal place in canvas units. All 15 pairs matched. The two distributions share an FAA origin. The weather sensor can be located elsewhere on the field. Recheck any mismatch before replacing the extract or updating the map.

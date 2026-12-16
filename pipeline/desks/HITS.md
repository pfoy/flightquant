# FlightQuant hits desk (owner 2026-12-16: "add mlq hits desk style to rotation"; modelled on MLQ's, AerospaceQuant's and DollarQuant's hits desks, read only)

The hits lane runs in EVERY rotation slot (AUTORUN step 3), weekdays and weekends. Trending air-travel news is caught within ~2 hours on weekdays and ~6 hours on weekends.

## What a hit looks like on this beat
- **Shared traits:**
  - a big name readers know: TSA, FAA, DOT/Duffy, the big four (American, Delta, United, Southwest), JetBlue, Alaska, Spirit/Frontier, Boeing, Airbus, Air India, Ryanair, NTSB
  - an everyday flyer stake: fees, refunds, delays, cancellations, outages, ground stops, miles and status, lounges, seats, safety, strikes before holidays, passports/REAL ID
  - ONE striking number: flights cancelled, passengers screened, points needed, dollars, minutes of delay, jets ordered
  - surprise or conflict: diverts, emergency, collides, fired, sued, strike, first, record, cuts, ends, overhauls
- **Proven shapes (our own log and MLQ):**
  - loyalty overhauls with a before/after table (AAdvantage 2027 was the top hit, x6 sources)
  - incidents with an airline or FAA statement (diversions, oxygen masks, ground collisions), published fast: most clicks come on days 0-1
  - strikes and outages before holidays (Porter, Aer Lingus, IndiGo/Azure)
  - route starts/returns with one number (19 years, 16 hours)
  - DOT/Congress actions on refunds and tarmac delays
  - TSA records and holiday numbers with our own computed comparisons

## Run (every slot)
1. `W=data/desk-runs/$(date +%m%d-%H%M); python3 pipeline/hitscan.py $W --hours <since last slot, min 3, max 12> --top 40`.
   - Feeds: travel Discover sites (Simple Flying, View from the Wing, One Mile at a Time, The Points Guy, AirlineGeeks, PYOK, Aviation A2Z, Skift, T+L, CNBC Travel, Fox Business), Google News air-travel packs (fees, labor, outages, FAA, TSA, loyalty), Google Trends US.
   - Read the `== health:` line. Drop a feed that keeps returning 403/404 (note it in the log); never work around a block.
   - Output: clusters (xN = sources), hit score, and new / maybe / COVERED against `src/data/news.json`. The matcher is rough: open the matched story for every `maybe` (it may need an UPDATE), and grep news.json for names on every `new`.
2. These sites are DEMAND signals. Write from the best source: official document first (airline/agency release, filing, FR notice, court record); credible named reporting is fine, attributed by name. Never present an aggregator-only or social-media claim as fact.
3. Pick every hit-shaped `new` row that clears the bar.
   - **Skip:** deals and card-bonus posts, trip reports, stock-move/"should you buy" pieces, analyst notes, foreign items with no US or traveller angle, resurfaced old news (a real uncovered event stays writable ~7 days if it still matters: lead with what's next), anything already covered.
4. **Headline:** 55-78 characters, who did what with ONE number inside (WRITER_BRIEF headline rule). Never clickbait: the number must be in the source.
5. **Follow-ups to our live stories:** an UPDATE (`updates` entry + sources) when there's a hard new fact: a statement, result, new date, number, official move.
6. Log the picks in the slot's news_log line as `hits: ...`.

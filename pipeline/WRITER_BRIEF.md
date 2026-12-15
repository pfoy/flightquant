# FlightQuant Writer Brief (shared by every newsroom writer agent)

Repo: /Users/peterfoy/code/flightquant. Stories live in ONE file, `src/data/news.json` (a JSON array, newest
anywhere; the site sorts by `publishedAt`). Add your story as a new object; edit no other story unless told to.
Read 2 recent stories in news.json first and check the slugs so you never duplicate one.
Read/write news.json with `pipeline/newsjson.py` (`load()` / `save()`) so the file keeps its format.

## Desks (the `category` field: exactly one of these six)
| Desk | Covers |
|---|---|
| Airlines & Routes | new routes, network changes, schedules, airline strategy, alliances, labor |
| Airports & Operations | FAA ground stops and delay programs, hub weather, ATC, airport projects, security incidents at airports, flight ops |
| Fleet & Orders | Airbus/Boeing/Embraer deliveries and orders, aircraft types, groundings, FAA certification |
| TSA & Demand | TSA checkpoint volumes, holiday peaks, capacity and demand data |
| Airline Finance | 10-K/10-Q results, guidance, margins, fares and unit revenue, cruise/hotel/OTA travel companies |
| Passenger Rights & Loyalty | DOT/EU261/UK261 rules, refunds, fees, enforcement, frequent-flyer and co-brand card programs |

The homepage (`src/components/FlightDesks.astro`) and `/news/` render one section per desk. A new desk needs
an owner decision, then edits to `DESKS` in `src/lib/content.ts` and FlightDesks.astro.

## Headline rule
Write the headline as a plain sentence: who did what, and what it means for travelers or the airline, with the
key number inside it. Lead with the actor ("FedEx Orders 16...", "Senate Passes..."), not a bare number.
Banned: a number forced to the front ("2 Alaska Air Executives..."), and the "Stat: Generic Tag" colon formula
("50 Minutes Saved: United Brings..."). One colon is fine only in a true quote or name. No outlet names.

## Schema
```json
{
  "slug": "lowercase-hyphenated, from the headline",
  "title": "55-80 chars, who did what, with the key number; see Headline rule",
  "category": "one desk name",
  "publishedAt": "ISO UTC, the time WE publish (the merge tool stamps it); never the date the news broke. Say when events happened in the text.",
  "readTime": "4 min read",
  "author": "FlightQuant <Desk> Desk",
  "image": "/images/news/<slug>.jpg",
  "imageAlt": "what the photo shows: carrier, aircraft type, airport",
  "imageCredit": { "author": "...", "license": "CC BY-SA 4.0", "licenseUrl": "...", "sourceUrl": "https://commons.wikimedia.org/wiki/File:..." },
  "excerpt": "1-2 sentences",
  "keyTakeaways": ["3-4 bullets with the numbers"],
  "body": ["plain-text paragraphs, no HTML, no markdown"],
  "visuals": [ { "after": 1, "chart": { } } ],
  "updates": [ { "date": "YYYY-MM-DD", "text": "Correction or new fact, dated." } ],
  "sources": [ { "label": "Agency or company: document", "url": "https://..." } ]
}
```

## Hard rules
- Every fact, number, date and quote comes from a page you actually fetched. Prefer the primary source (FAA,
  DOT, TSA, NTSB, SEC filing, airline or airport press release, Federal Register, EUR-Lex) plus one independent
  outlet. Your training data predates these events: never fill gaps from memory.
- No official document, or it's blocked? Credible named reporting is fine (Reuters, AP, Bloomberg, CNBC, WSJ,
  Skift, The Air Current, Aviation Week, local news, airline-trade press), attributed by name in the text.
  Unconfirmed insider or social-media claims are reported as claims, never as fact.
- If a site blocks you (403/401), do not work around it and do not use search-snippet text as fact: use another
  source (official or credible reporting) or drop the claim. Never use the owner's browser. Never cite news.google.com redirects.
- Site data first: TSA counts from `src/data/tsa_daily.json` / `tsa_volumes.json` (prior year = same weekday
  364 days earlier), hub weather from `metars.json`, FAA status from `faa_status.json`, 10-K figures from
  `companies.json`. Passenger-rights amounts must match `src/data/facts.ts` (EU261 EUR 250/400/600,
  UK261 GBP 220/350/520, DOT refunds 7 business days card / 20 calendar days other).
- FAA status: only ground stops, ground delay programs and arrival/departure delays (`kind: "delay"`) and full
  unscheduled closures (`kind: "closure"`) are disruptions. NOTAM closures to transient GA, PPR rules, military
  VTOL and curfews (`restriction` / `scheduled`) are not; never add them into a "delays" count.
- Own math (YoY, margins, averages) is fine; label it as FlightQuant's calculation.
- Zero em dashes. No hype (massive, stunning, skyrocket, plummet, chaos, nightmare, landscape, delve, game-changer).
- Wrong after publishing? Add an `updates` entry (dated, says what was wrong and what is right). Leave dated
  facts that were true when published.
- Cover photo: a real, credited photo that shows the RIGHT carrier, airport or aircraft type. Never a foreign
  carrier on a US story, never a different airport, never a near-duplicate of another story's cover (grep
  news.json). Set it with:
  `python3 pipeline/news_figures.py --cover "File:<Commons file>.jpg" <slug> --alt "..."`
  (checks the license: CC0, public domain, CC BY, CC BY-SA). US government photos (FAA, NTSB, TSA, DOT, NASA,
  DoD) are public domain. A sister ship or sister type is fine if imageAlt says so
  (e.g. "Air India A350-900, sister type of the A350-1000").
- No fitting real photo (wrong airline, wrong type, generic subject such as a TSA line, a delay board, a
  strike, a lawsuit, a storm-hit ramp)? Don't force a bad match: give an `imagePrompt` instead and the
  editor makes a Gemini cover (credited "AI-generated illustration (Google Gemini)"). The prompt describes a
  literal news-photo scene of the real subject, natural colour, one clear focal subject, 16:9. No text, no
  logos, no airline liveries or tail art (Gemini fakes them), no recognisable real people, no specific real
  aircraft registration, no symbolic props (papers, gavels on desks, hourglasses). Never use AI for a real
  event photo the reader could mistake for the actual incident (a crash, a collision): there use a real
  photo of the aircraft type or the airport.
- Finish with `python3 pipeline/news_qa.py <slug>`; fix every FAIL. Read the NOTE lines.

## Visuals where they fit (adapted from MLQ.ai's newsroom rules)
Not a quota: a routine brief with nothing to show needs nothing. But never skip a visual on stories that
obviously call for one. Every visual is official or primary-source data, never decorative, and links to its
source. `after` = index of the body paragraph it follows (0-based). Schema: `src/components/StoryExhibit.astro`.
1. **The post is the news.** An airline, airport, FAA, DOT, TSA or NTSB account (or a named CEO, governor,
   Secretary) announced it on X: embed the original post,
   `{"after": 0, "embed": {"type": "x", "url": "https://x.com/<handle>/status/<id>", "caption": "..."}}`.
   Verify the status URL resolves (`https://publish.twitter.com/oembed?url=<url>` returns JSON). Official
   YouTube (FAA explainer, airline announcement): `{"type": "youtube", "url": "..."}`. Never a repost or screenshot.
2. **Aircraft and airports.** Fleet, delivery and route stories: a Wikimedia Commons photo of the actual type in
   the actual carrier's livery (registration in the caption when known). In-article:
   `python3 pipeline/news_figures.py --commons "File:..." <slug> --after N --caption "..."`.
3. **Official documents.** FAA airworthiness directives, emergency orders, DOT final rules and consent orders,
   NTSB preliminary reports: show the one page that carries the news (the AD's "Unsafe Condition"/"Required
   Actions", the penalty paragraph), never a cover page:
   `python3 pipeline/news_figures.py --pdf <PDF URL> <slug> --page P --after N --caption "..." --source "FAA AD 2026-xx-xx" --source-url <landing page>`.
4. **Numbers over time** from the site's data: TSA throughput (line chart, this year vs. same weekday last year,
   from `tsa_daily.json`), airline 10-K results (table or hbar from `companies.json`), hub weather (table from
   `metars.json`). `{"chart": {"type": "line|bar|hbar", "title": "...", "categories": [...], "series":
   [{"name": "...", "data": [...]}], "y_axis_format": "M|$B|%", "footnote": "Source: ..."}}`. One measure,
   at most 4 series, every number from a cited source, footnote says what was counted.
5. **A strong verbatim quote** from an official or named executive, from a page you fetched:
   `{"quote": {"text": "...", "attribution": "Name", "role": "Title, Organization"}}`. Never paraphrase inside quotes.
6. **Comparisons across rows** (fees, compensation tiers, fleet counts): `table`, at most 5 columns, no sentences in cells.

`news_qa.py <slug>` prints a NOTE when a TSA or 10-K story has no chart/table, a story cites an X post without
embedding it, or cites an FAA/DOT/NTSB document without showing it. In your report, say which visual each
story got, or "none (why)".

## Report back
Per story: slug, desk, headline (chars), publishedAt, visuals, cover (Commons file + license), sources; then
anything unverified, dropped, or where the premise turned out different.

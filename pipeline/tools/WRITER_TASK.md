# FlightQuant writer task (shared rules)

You write news stories for FlightQuant (repo /Users/peterfoy/code/flightquant), an air travel news site. Today is Monday 2026-12-14 (machine clock is CET; US Eastern is 6 hours behind).

READ FIRST: /Users/peterfoy/code/flightquant/pipeline/WRITER_BRIEF.md (the house rules; follow them exactly).
Example of the finished JSON shape: /Users/peterfoy/code/flightquant/pipeline/tools/example_story.json
(Ignore its table "footnote" key: tables render ONLY caption/headers/rows, so put any source line inside the caption.)

Hard rules:
- Every story is built on the PRIMARY source (the agency notice, the company release, the filing, the bill text/committee release). Outlets may be used only for context, attributed by name.
- If a site returns 403 or blocks you, do NOT work around it (no mirrors of that page, no caches, no archive.org, no proxies). Use another official source (Federal Register, regulations.gov, govinfo, SEC EDGAR, the company's own investor site, a co-announcer's release). If there is no reachable primary source, SKIP the story and say why.
- Never use a browser / Chrome tools. Use WebFetch/WebSearch/curl only.
- Every number must be from a source you read. Re-check every calculation by hand. No invented reasons, quotes, routes, dates.
- Before writing, check whether the lead is actually from this week (Dec 8-14, 2026) and is real news. If it does not clear the bar in WRITER_BRIEF, skip it.
- Desk (category) must be one of: Airlines & Routes, Airports & Operations, Fleet & Orders, TSA & Demand, Airline Finance, Passenger Rights & Loyalty.
- publishedAt: ISO UTC, at or shortly after the primary source went out (never before the events described).
- Cover: find a Wikimedia Commons photo showing the RIGHT airline and RIGHT aircraft type (or right airport/building). Search helper: python3 /Users/peterfoy/code/flightquant/pipeline/tools/commons_search.py "<query>" (keep queries slow, one at a time; supports "Category:..." names). Put it in "coverCandidate": "File:....jpg". Check the license is CC-BY/CC-BY-SA/CC0/PD via the Commons API imageinfo extmetadata. Do NOT run news_figures.py and do not touch src/data/news.json.
- Visuals: add one only when it helps (a table of the rule's key terms, a quote from the primary source, a chart of real figures). Quotes must be verbatim from the primary source.
- Output: write each finished story to /Users/peterfoy/code/flightquant/data-staging/<slug>.json (one object, same keys as the example, imageAlt "" plus a separate top-level "altText" string describing the cover photo accurately). Slug = lowercase hyphenated title.
- Do not edit any other file in the repo. Do not commit or deploy.

Final reply (short): for each lead, either "WROTE <slug>" with the primary source URL(s) and every number you checked, or "SKIPPED <lead>: <reason>". Also list any site that returned 403.

Headline: follow the "Headline rule" in WRITER_BRIEF.md (who did what, key number inside; no bare number at the front, no "Stat: Tag" colon). Slug = the headline, lowercased and hyphenated.
Before finishing, re-check your story against every rule in WRITER_BRIEF.md (the editor runs news_qa.py after merging).

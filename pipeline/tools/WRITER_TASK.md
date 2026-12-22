# FlightQuant writer task (shared rules)

You write news stories for FlightQuant (repo /Users/peterfoy/code/flightquant), an air travel news site. Today is Wednesday 2026-12-23. Machine time is CET, six hours ahead of US Eastern. Prioritize developments since the most recent slot in pipeline/news_log.md.

READ FIRST: /Users/peterfoy/code/flightquant/pipeline/WRITER_BRIEF.md (the house rules; follow them exactly).
Example of the finished JSON shape: /Users/peterfoy/code/flightquant/pipeline/tools/example_story.json
(Ignore its table "footnote" key: tables render ONLY caption/headers/rows, so put any source line inside the caption.)

Hard rules:
- Sources: use the best source you can get. An official document (agency notice, company release, filing, bill text, court record) is best when one exists: cite and link it. When there isn't one, or it is blocked, credible named reporting is fine (Reuters, AP, Bloomberg, CNBC, WSJ, Skift, The Air Current, Aviation Week, local TV/newspapers, airline-trade press): attribute each fact to the outlet by name ("according to Skift"). Statements given to reporters are fine, attributed. Never present an unconfirmed insider or social-media claim as fact: say who claims it and that the company hasn't confirmed.
- If a site returns 403 or blocks you, do NOT work around it (no mirrors of that page, no caches, no archive.org, no proxies). Use another source instead, including credible reporting about it. Only SKIP if you cannot confirm the core fact from any credible source.
- Never use a browser / Chrome tools. Use WebFetch/WebSearch/curl only.
- Every number must be from a source you read. Re-check every calculation by hand. No invented reasons, quotes, routes, dates.
- Before writing, check the lead is fresh (broke or moved in the last few days, Dec 15-19, 2026) and that people would want to read it. Viral and trending air-travel stories (incidents, fees, lawsuits, strikes, outages, big orders) are worth writing even without an agency trigger.
- Desk (category) must be one of: Airlines & Routes, Airports & Operations, Fleet & Orders, TSA & Demand, Airline Finance, Passenger Rights & Loyalty.
- publishedAt: leave it as the current UTC time; the merge tool overwrites it with the real publish time. Never backdate a story to when the news broke. Put event dates in the text ("on Dec. 7, American said...").
- Cover: find a Wikimedia Commons photo showing the RIGHT airline and RIGHT aircraft type (or right airport/building). Search helper: python3 /Users/peterfoy/code/flightquant/pipeline/tools/commons_search.py "<query>" (keep queries slow, one at a time; supports "Category:..." names). Put it in "coverCandidate": "File:....jpg". If no real photo fits (see the brief's cover rules), leave coverCandidate out and give "imagePrompt" (a literal news-photo scene, no text/logos/liveries/real people); the editor makes a Gemini cover. Never AI for a crash or collision. Check the license is CC-BY/CC-BY-SA/CC0/PD via the Commons API imageinfo extmetadata. Do NOT run news_figures.py and do not touch src/data/news.json.
- Visuals (MLQ-style enrichment; a table alone is not enough when a better visual fits): official document -> key page as a figure (give the PDF URL + page number in your report; the editor runs news_figures.py --pdf); fleet/cabin/route launch -> a second Commons photo of the actual type/livery/cabin for in-article use (give the File: name + license); official X post -> embed (verify via publish.twitter.com/oembed); numbers over time -> chart. Add one only when it helps (a table of the rule's key terms, a quote from the primary source, a chart of real figures). Quotes must be verbatim from the primary source.
- Output: write each finished story to /Users/peterfoy/code/flightquant/data-staging/<slug>.json (one object, same keys as the example, imageAlt "" plus a separate top-level "altText" string describing the cover photo accurately). Slug = lowercase hyphenated title.
- Do not edit any other file in the repo. Do not commit or deploy.

Final reply (short): for each lead, either "WROTE <slug>" with the primary source URL(s) and every number you checked, or "SKIPPED <lead>: <reason>". Also list any site that returned 403.

Headline: follow the "Headline rule" in WRITER_BRIEF.md (who did what, key number inside; no bare number at the front, no "Stat: Tag" colon). Slug = the headline, lowercased and hyphenated.
Before finishing, re-check your story against every rule in WRITER_BRIEF.md (the editor runs news_qa.py after merging).

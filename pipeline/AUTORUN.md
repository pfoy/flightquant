# FlightQuant newsroom slot (adapted from DollarQuant's pipeline/AUTORUN.md, read-only there)

Each run is one slot. The cron prompt names it. Times are CET (machine time); ET = CET - 6h.

| Days | CET | ET | Label | Focus |
|---|---|---|---|---|
| Mon-Fri | 15:37 | 09:37 | Morning | TSA daily numbers (posted ~9am ET), overnight FAA programs, Federal Register (posts 8:45 ET), airline releases |
| Mon-Fri | 19:07 | 13:07 | Midday | DOT/FAA/NTSB newsrooms, SEC 8-K/10-Q filings, Airbus/Boeing, routes and loyalty |
| Mon-Fri | 23:37 | 17:37 | Evening | FAA afternoon delay programs and ground stops (real delays only), after-close filings, late airline news |
| Sat-Sun | 16:07 | 10:07 | Weekend AM | TSA numbers, FAA status, anything official |
| Sat-Sun | 23:07 | 17:07 | Weekend PM | FAA delays, airline releases |

Calendar: Boeing orders and deliveries post on the 2nd Tuesday of the month (investors.boeing.com); Airbus
orders and deliveries around the 5th-8th of the month (airbus.com press); airline 10-Q/10-K season mid-Jan,
mid-Apr, mid-Jul, mid-Oct; DOT Air Travel Consumer Report monthly.

**Judgment, not quotas.** Publish what people read: breaking air-travel news, viral hits, and strong
planned pieces when news is thin. Don't pad and don't sit idle. Use the best sources you can get (an official
document is great when there is one; credible named reporting is fine, especially for viral hits) and never
invent a figure. Quality beats volume; Google's scaled-content rules are the main risk.

1. **Tree.** `cd /Users/peterfoy/code/flightquant && git status --short`. Stage only your own files.
2. **Data.** `python3 scripts/fetch_data.py faa tsa metar`. Read `src/data/faa_status.json`: only
   `kind: delay|closure` count as disruption.
3. **Gather.** Federal Register (DOT/FAA, last 2 days, skip routine airspace/SIAP), DOT/FAA/NTSB/TSA
   newsrooms, SEC EDGAR 8-Ks for DAL UAL AAL LUV JBLU ALK ULCC SKYW ALGT BA, airline/Airbus/Boeing
   newsrooms.
   **Hits desk (required, every slot):** `W=data/desk-runs/$(date +%m%d-%H%M); python3 pipeline/hitscan.py $W --hours <since last slot, 3-10>`.
   It scans travel Discover sites, Google News air-travel packs and Google Trends, clusters by story (xN = sources)
   and marks new/maybe/COVERED against news.json. Pick every `new` row people would read: a big name (TSA, FAA,
   the big airlines, Boeing) or an everyday flyer stake (fees, refunds, delays, outages, miles, lounges, safety),
   ONE striking number, surprise or conflict. Skip deals, card-bonus posts, trip reports and stock-move chatter.
   Write from the best source available: official document first; credible named reporting is fine, attributed.
   Log the picks as `hits: ...` in the log line. A research subagent may do the sweep (read-only).
4. **What others shipped.** `git log --since="6 hours ago" --oneline` and the newest slugs in news.json.
   Check outlets for the same item: a covered item needs a new angle from the primary source or an UPDATE
   (`updates` entry) to our own story, never a duplicate.
5. **Write.** Writer agents (1-3 items each) follow `pipeline/WRITER_BRIEF.md`. Give desk, primary URL,
   facts, suggested visual. Never the owner's Chrome; never work around a 403.
6. **Covers/visuals/QA.** `python3 pipeline/news_figures.py --cover ...`, then
   `python3 pipeline/news_qa.py <new slugs>` (and `--update <slugs>` for updated stories); fix every FAIL, act on NOTEs.
   publishedAt is the time we publish (merge tool stamps it; QA fails a new story dated over 3h ago). Never backdate to when the news broke. Also replace 1-2 uncredited
   (AI-looking) covers per slot with credited Commons photos of the right airline and type
   (`python3 pipeline/news_qa.py --notes | grep -i credit`).
7. **Build + deploy.** `npm run build && npx wrangler pages deploy dist --project-name flightquant --branch main`,
   then `curl -s -o /dev/null -w "%{http_code}" https://flightquant.com/news/<slug>/` = 200 for each.
8. **Commit.** `GIT_AUTHOR_NAME="Peter Foy" GIT_AUTHOR_EMAIL="peterfoy@Peters-MacBook-Pro.local"
   GIT_COMMITTER_NAME="Peter Foy" GIT_COMMITTER_EMAIL="peterfoy@Peters-MacBook-Pro.local" git commit ...`,
   message `newsroom: <label> <YYYY-MM-DD HH:MM> (N new, M updated)` + Co-Authored-By trailer. Never push.
9. **Log.** One line in `pipeline/news_log.md`:
   `- YYYY-MM-DD HH:MM CET <label> | published N: <slugs> | updated M | covers fixed K | skipped: <reasons>`.
10. **Schedule check.** CronList should show 5 recurring slot jobs (one per row of the table above) with prompt
   `FlightQuant newsroom slot <HH:MM> <label>: read /Users/peterfoy/code/flightquant/pipeline/AUTORUN.md and follow it exactly.`
   Recreate any that are missing (recurring, not one-shot; they die on logout and expire after 30 days). Never duplicate.
   Ask the owner questions in plain chat text, never in pop-up dialogs.

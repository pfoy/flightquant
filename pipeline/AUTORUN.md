# FlightQuant newsroom slot (adapted from DollarQuant's pipeline/AUTORUN.md, read-only there)

Each run is one slot of `pipeline/desks/rotation.json` (MLQ-style desk rotation plus a hits desk; owner 2026-12-16).
The cron prompt names the slot (CET time, label, desks). If it doesn't, pick it yourself: Mon-Fri CET use the latest
`weekday_slots` time at or before now (12 slots); Sat/Sun use `slots` (00:17, 10:17, 16:17, 21:17 CET). Times are CET
(machine time); ET = CET - 6h. Desk keys: routes, airports, fleet, tsa, finance, rights (FULL = all six desks).

**Every slot:** hits desk (`pipeline/desks/HITS.md`), official layer (FAA status, Federal Register, DOT/FAA/NTSB/TSA,
SEC 8-Ks, airline/Airbus/Boeing newsrooms) and the what-others-shipped check. **Desk research** goes deeper only on the
slot's desks (rotation.json `desks`; FULL = all). A quiet desk slot can publish 0; a weekday FULL slot that publishes
0-1 says why in the log. TSA numbers (posted ~09:00 ET) are picked up in the 15:37 slot (16:17 on weekends).

Calendar: Boeing orders and deliveries post on the 2nd Tuesday of the month (investors.boeing.com); Airbus
orders and deliveries around the 5th-8th of the month (airbus.com press); airline 10-Q/10-K season mid-Jan,
mid-Apr, mid-Jul, mid-Oct; DOT Air Travel Consumer Report monthly.

**Judgment, not quotas.** Publish what people read: breaking air-travel news, viral hits, and strong
planned pieces when news is thin. Don't pad and don't sit idle. Use the best sources you can get (an official
document is great when there is one; credible named reporting is fine, especially for viral hits) and never
invent a figure. Quality beats volume; Google's scaled-content rules are the main risk.

1. **Tree.** `cd /Users/peterfoy/code/flightquant && git status --short`. Stage only your own files.
   Read the last 10 lines of pipeline/news_log.md and pipeline/carryover.txt. Set the date in
   pipeline/tools/WRITER_TASK.md to today and cover the gap since the last slot.
2. **Data.** `python3 scripts/fetch_data.py faa tsa metar`. Read `src/data/faa_status.json`: only
   `kind: delay|closure` count as disruption.
3. **Gather.** Federal Register (DOT/FAA, last 2 days, skip routine airspace/SIAP), DOT/FAA/NTSB/TSA
   newsrooms, SEC EDGAR 8-Ks for DAL UAL AAL LUV JBLU ALK ULCC SKYW ALGT BA, airline/Airbus/Boeing
   newsrooms.
   **Hits desk (required, every slot):** follow `pipeline/desks/HITS.md`
   (`W=data/desk-runs/$(date +%m%d-%H%M); python3 pipeline/hitscan.py $W --hours <since last slot, 3-12> --top 40`).
   Pick every `new` row people would read, write from the best source available (official first; credible named
   reporting is fine, attributed). Then desk research (WebSearch) for the slot's desks, plus carryover and earlier skips.
   Log the picks as `hits: ...` in the log line. A research subagent may do the sweep (read-only).
4. **What others shipped.** `git log --since="6 hours ago" --oneline` and the newest slugs in news.json.
   Check outlets for the same item: a covered item needs a new angle from the primary source or an UPDATE
   (`updates` entry) to our own story, never a duplicate.
5. **Write.** Writer agents (1-3 items each) follow `pipeline/WRITER_BRIEF.md`. Give desk, primary URL,
   facts, suggested visual. Never the owner's Chrome; never work around a 403.
5b. **Enrich (every slot, MLQ-style; owner 2026-12-17: "tables/cover photos are table stakes").** After merging, go
   through each new or updated story and add the visual that fits, not a quota: a table alone is not enrichment.
   - **Source visuals first (MLQ's main enrichment; blockdecode .claude/skills/newsroom-batch/SKILL.md "source
     visuals", read-only):** 1-3 credited visuals from the company's or agency's own release: the cabin/aircraft/product
     photo in the airline's, Airbus's or Boeing's press release, the chart or slide from an 8-K EX-99 or investor deck,
     the official data chart. Pending `figure` with `fetch` on the official host, caption attributed ("as published by
     United"), then `news_figures.py <slug>`. Every launch, product, cabin, delivery and earnings story with an official
     visual gets one. No browser (Chrome is for Gemini covers only); skip hosts that block us.
   - `agenda` for dates and deadlines (strike windows, rule effective dates, route start dates).
   - Official document (NTSB prelim, FAA AD/order, DOT/OIG memo, CAA/court ruling, filing PDF): its key page as a
     `figure` (`news_figures.py --pdf ... --page P`), never a cover page.
   - Fleet, delivery, cabin, route-launch story: an in-article Commons photo of the actual type in the actual livery
     (or the cabin/terminal), different from the cover (`news_figures.py --commons`).
   - The news is an official X post or video (FAA, airline, NTSB, Secretary, CEO): `embed` it (oembed check).
   - Numbers over time: a `chart` (TSA from tsa_daily.json, jobs/fares/delays from the source data).
   - Rows to compare: `table`; a strong on-record line: `quote`.
   Writers report "visuals: <type/source>" or "none (why)" per story; act on every `NOTE ... visual:` line from
   news_qa.py (add it, or log why not). Log `enriched: <slug>=<type>` in the slot's log line.
6. **Covers/visuals/QA.** `python3 pipeline/news_figures.py --cover ...`, then
   `python3 pipeline/news_qa.py <new slugs>` (and `--update <slugs>` for updated stories); fix every FAIL, act on NOTEs.
   publishedAt is the time we publish (merge tool stamps it; QA fails a new story dated over 3h ago). Never backdate to when the news broke. Also replace 1-2 uncredited
   (AI-looking) covers per slot with credited Commons photos of the right airline and type
   (`python3 pipeline/news_qa.py --notes | grep -i credit`).
   **Gemini covers (fallback, owner 2026-12-15):** for any story the merge tool flags `NEEDS GEMINI COVER`, or
   whose best Commons match is a poor fit. Same flow as PointsQuant/RatesQuant/GamedayQuant:
   - Chrome only for this. `tabs_context_mcp` first, then `tabs_create_mcp` for your OWN tab; never use, navigate
     or close any other tab; re-check the URL before closing yours at the end.
   - Account: https://gemini.google.com/u/0/app (peter.foy5) first; /u/1 (peter@mlq.ai) only if /u/0 shows a limit.
     Never a dealroom.co account. Never sign in or type credentials. Check the prompt box is empty before typing.
   - New chat per image. Prompt: `Create an image, 16:9 landscape: <imagePrompt>`. One at a time, human pace.
   - Download: the image's "More options" (…) menu, then "Download" (use find + ref clicks; older UI had a "Download full size" button). Wait up to 30s. ~/Downloads is shared with other newsrooms:
     `touch` a marker first, look only at files newer than it, Read each and claim only the one matching your prompt.
   - Look at it: no fake lettering, logos, liveries, mangled aircraft (wrong engine count, extra wings). Redo if off.
   - Install: `python3 pipeline/tools/gemini_cover.py <slug> <file> --alt "<what it shows>"`.
   - Chrome not connected or Gemini at its limit: publish with the closest honest Commons photo, log `covers todo: <slugs>`.
7. **Build + deploy.** Build from this working tree: production includes product pages that exist only here
   (e.g. /aircraft/, /weekly/), so a clean build from HEAD would delete them. Never revert or stage other
   sessions' files. `npm run build && pipeline/tools/predeploy_check.sh && npx wrangler pages deploy dist --project-name flightquant --branch main`
   (the check stops the deploy if any live sitemap page is missing from dist/; if npx fails with ETARGET on a just-published
   wrangler, pin the cached one: `npx wrangler@4.174.0 pages deploy ...`), then
   `curl -s -o /dev/null -w "%{http_code}" https://flightquant.com/news/<slug>/` = 200 for each.
8. **Commit.** `GIT_AUTHOR_NAME="Peter Foy" GIT_AUTHOR_EMAIL="peterfoy@Peters-MacBook-Pro.local"
   GIT_COMMITTER_NAME="Peter Foy" GIT_COMMITTER_EMAIL="peterfoy@Peters-MacBook-Pro.local" git commit ...`,
   message `newsroom: <label> <YYYY-MM-DD HH:MM> (N new, M updated)` + Co-Authored-By trailer. Never push.
9. **Log.** One line in `pipeline/news_log.md`:
   `- YYYY-MM-DD HH:MM CET <label> | published N: <slugs> | updated M | covers fixed K | skipped: <reasons>`.
10. **Schedule check.** CronList should show 16 recurring slot jobs, one per rotation.json slot: 12 weekday
   (`M H * * 1-5`) and 4 weekend (`M H * * 0,6`), prompt
   `FlightQuant newsroom slot <HH:MM CET> <label> (desks: <keys or all>): read /Users/peterfoy/code/flightquant/pipeline/AUTORUN.md and follow it exactly.`
   Recreate any that are missing (recurring; they die on logout and expire after 30 days). Never duplicate. If a slot
   is still running when the next fires, finish it, then run the next with a window covering both.
   The Codex LaunchAgents (pipeline/tools/newsroom_schedule.py) are OFF since 2026-12-15 19:00: don't re-enable
   them; only one scheduler runs the newsroom (owner moved it back to the Claude session).
   Ask the owner questions in plain chat text, never in pop-up dialogs.

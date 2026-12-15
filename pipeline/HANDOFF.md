# FlightQuant: handoff for a new session (written 2026-12-15 16:30 CET)

Read this, then pipeline/AUTORUN.md. You are taking over the FlightQuant newsroom (air travel news site
modeled on MLQ.ai; news ~95% of the work, evergreen/data pages build authority). Quality beats volume;
Google "scaled content" rules are the main risk.

## Files that run the system
- `pipeline/AUTORUN.md`: one newsroom slot, step by step (slot table, hits desk, writers, covers, QA, deploy,
  commit, schedule check). Follow it exactly when a slot fires.
- `pipeline/WRITER_BRIEF.md`: house rules (headline rule, sourcing, schema, visuals, covers).
- `pipeline/tools/WRITER_TASK.md`: the brief every writer subagent gets. UPDATE ITS DATE LINE each day
  ("Today is <weekday> YYYY-MM-DD" and the freshness window).
- `pipeline/tools/merge_staging.py <slug>`: merges data-staging/<slug>.json into src/data/news.json, stamps
  publishedAt = now, fetches the Commons cover, flags `NEEDS GEMINI COVER`.
- `pipeline/tools/gemini_cover.py <slug> <file> --alt "..."`: installs a Gemini cover (AI credit).
- `pipeline/hitscan.py`, `pipeline/news_qa.py`, `pipeline/news_figures.py`, `pipeline/newsjson.py`.
- `pipeline/news_log.md` (one line per slot: read the last ~8 lines first), `pipeline/carryover.txt`
  (leads waiting on a trigger), `pipeline/evergreen/CATEGORY_KING.md` (data-asset plan, only when asked).

## Schedule (paused locally on December 15, 2026)
The owner moved newsroom runs elsewhere. All five local jobs were unloaded and archived.
Do not enable them unless the owner explicitly resumes local scheduling.

When enabled, five recurring macOS LaunchAgents use machine time and the slot table in AUTORUN.md.
Run `python3 pipeline/tools/newsroom_schedule.py` to check them or add `--ensure` to restore missing jobs.
Jobs run Codex CLI with live search and automatic approval review while the user is logged in.
They persist across sessions. A missed slot can run on wake. Logs go to ~/Library/Logs/FlightQuant/.
Never add a second scheduler. After a pause, catch up from the last news_log line.

## Owner rules (standing)
- Short, plain-language reports. Ask questions in plain chat text, never pop-up dialogs.
- Decide editorial/quality calls yourself; don't ask. Don't be too cautious: run the hits desk every slot;
  credible named reporting is fine when there's no official doc (attribute it). Unconfirmed claims = claims.
- 403 = use another source (incl. credible reporting about it); never a workaround (mirrors, caches, archive).
- Chrome: ONLY for Gemini covers, in your own new tab (tabs_context_mcp, tabs_create_mcp, close only yours).
  Account https://gemini.google.com/u/0/app first, /u/1 if limited; never a dealroom.co account; never sign
  in. ~/Downloads is shared with other newsrooms: touch a marker, Read each new file, claim only yours.
  Writers never use Chrome. Real Commons photo first; Gemini only when nothing fits; never AI for a crash.
- publishedAt is the real publish time (merge tool stamps it). Never backdate to when news broke.
- Headlines: who did what with the key number; no bare leading number, no "Stat: Tag" colon.
- Deploy: `npm run build && npx wrangler pages deploy dist --project-name flightquant --branch main`, then
  curl each new page for 200 (a fresh deploy can 404 for ~30s; retry with ?v=random).
- Commit with author+committer "Peter Foy" <peterfoy@Peters-MacBook-Pro.local>, trailer
  `Co-Authored-By: OpenAI Codex <noreply@openai.com>`. Stage only your own files. NEVER push.
- Read only: never modify the dollarquant or blockdecode repos (sister-site patterns live there).
- Never put the owner's email or personal details in external requests.

## Release baseline after the December 15 catch-up
Production e87c4086 has 60 articles. Check the latest deployment and news_log before each run.
For this deployment we extracted commit 9592e09 into a clean temporary directory, overlaid
the committed newsroom public assets, src/data/news.json, src/components/PhotoCredit.astro
and src/lib/content.ts from main, then applied the main diff since d500f9f for
src/pages/airlines/[ticker].astro and src/pages/sitemap-index.xml.ts to retain the product links.
We preserved the existing full-height passport cover from production. Use the same approach
while production is on this baseline. Compare against production before publishing, especially
if another session has deployed. Include the slot's FAA, METAR and TSA snapshots in the build.

## Historical state at handoff
- Last slot: 2026-12-15 16:16 CET Morning (commit 050aa5b). 53 stories live; all QA-passing.
- Today published: JFK El Al/Endeavor collision (+FAA update), JAL ORD rejected takeoff, DFW D10 staffing
  stops (first Gemini cover), Porter strike notice, TSA Sunday -12.7% (+Monday update), online passports,
  Austrian Vienna-Perth, Southwest MAX 7 schedule.
- Open leads: see pipeline/carryover.txt (Porter strike Dec 17, CDC attestation Dec 18, ROTOR Act House,
  JFK investigation, held AA award ruling, Ryanair breach, DOT tarmac notice).
- Working tree has many uncommitted files from OTHER sessions (src/pages, scripts, components, docs).
  Leave them alone; stage only what you change.
- Evergreen backlog (only when asked): BTS on-time refresh (Sep 2026/Aug 2025 downloads failed), on-time rows
  on airport/airline pages, orders & deliveries tracker, airline scorecard.

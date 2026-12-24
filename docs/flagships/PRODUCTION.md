# December 14 production release

[FlightQuant](https://flightquant.com/) · [Maintenance](MAINTENANCE.md) · [Roadmap](README.md)

Production used the static output of af41d4242cf40013b46c52f868aaf0f806414ac5. The local branch is checkpoint/phase1-release-20261214. The public GitHub repository was unchanged. No schedules or newsroom records were edited. The weekly review links to existing stories. No synthetic results are presented as actual flights.

- Cloudflare Pages project flightquant, production branch main, deployment 1528c625-ddd3-4c93-bcfa-328d444ee25d. The prior production deployment was d72874f2-e6b7-4c36-a020-97e1273cf8f1.
- The release includes the homepage tool links, keyboard skip links, 15 NOAA reports fetched at 17:57:46 UTC and an FAA report observed at 17:57:03 UTC. Times describe snapshots. Check the timestamps and official links before relying on any report.
- The isolated build generated 103 HTML files including the error page. All 25 Node suites, 42 Python tests, 390 simulated comparisons, fact checks and eight deep profiles passed. Static accessibility checks covered 36 product pages, 160 table regions and 83 controls. The largest HTML file compressed to 60,047 bytes. These measurements do not measure real device performance.
- After propagation, all 112 requested pages, feeds, styles and scripts returned HTTP 200 on the custom domain. 109 matched the build by SHA-256. About, Contact and Editorial Policy matched after normalizing Cloudflare email protection. Initial differences included four temporary 404s. Recheck all exceptions after a rollout. The 45 article URLs, titles and excerpts matched the pre-release index.
- Browser attachment failed on the desktop app network policy. Mobile, keyboard, interactive print, return use, raw flight archive evidence and manufacturer coverage remain open. The alternate BTS service quality ZIP returned 403. No route rankings were released.

## Repeat the deployment check

Save the public search index outside the repository. Run `python3 -B scripts/check_release.py PATH_TO_LIVE_INDEX > /private/tmp/flightquant-manifest.json` against the isolated build. Inspect changes to articles, links, artifact types and sizes. Compare a fresh manifest immediately before uploading. Verify the Cloudflare production ID is still the expected predecessor. Reconcile any concurrent newsroom release first.

After publication, compare the custom domain with that manifest. Recheck every mismatch, including each asset required by new pages. If recovery is needed, check the latest production ID and any newer newsroom changes first. Select the verified preceding successful production release in [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/) and repeat the same checks. A site rollback does not revert browser storage or local working files.

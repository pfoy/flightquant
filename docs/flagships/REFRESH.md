# Local refresh and recovery

## Scope

From an isolated checkout with a clean build, preserve the complete static bundle, src/data and the departure-hours CSV used at build time. Keep the Git checkpoint, source receipts and review record separately. The archive is local. It never writes to the original build, installs a release or changes the live site. A digest identifies bytes. It cannot certify the accuracy of the source, the copy or the reporting scope.

## Review and capture

1. Use a private local folder outside the checkout for STORE. Keep one archive per coverage policy. Use a local filesystem with file locking and atomic renames. Retain the prior edition and record its full revision and digest before starting review. For a first edition use `empty`.
2. Work from a copy of the intended product checkpoint. Review raw receipts and timestamps with the [source-specific checks](MAINTENANCE.md#each-refresh). Build with `npm run build` and rerun the dependent suites. Stop for unexpected counts, coverage gaps, changed fingerprints or stale sources. Inspect printed results and any editorial interpretation. Record affected dates and evidence for a correction.
3. Inspect the candidate. Keep the full Current token and Candidate digest in the review record. Check additions, changes and removals. Only use the reviewed values for EXPECT and DIGEST. Never automatically approve the latest output.

```sh
python3 -m scripts.refresh_archive inspect "$STORE"
python3 -m scripts.refresh_archive capture "$STORE" --expect "$EXPECT" --digest "$DIGEST"
python3 -m scripts.refresh_archive verify "$STORE" --digest "$DIGEST"
```

A matching repeat keeps the same revision. A different candidate needs a new review. The lock checks the revision again after staging. If another writer won, inspect the new edition before reconsidering the pending changes. Missing prior HTML or data files block capture. For an intentional removal document the change and start a separate archive. A stopped writer can leave an unselected directory. Verify it by digest before retrying. Never infer the selected edition from directory order.

## Recovery

Use the trusted digest from the saved review. For a damaged CURRENT pointer, select a known good digest explicitly. Verification does not depend on the pointer.

```sh
python3 -m scripts.refresh_archive verify "$STORE" --digest "$DIGEST"
python3 -m scripts.refresh_archive restore "$STORE" --digest "$DIGEST"
```

Restore returns a new verified directory. It leaves CURRENT and the working checkout alone. Compare its contents against the previous manifest. If damaged, use a second independent copy. The local lock and rename do not protect against disk loss. Keep durable copies outside temporary storage. To recover a product change, bring only the affected inputs and interpretation into a clean candidate, rebuild and retest. Never deploy a historical bundle over newer newsroom stories. Recheck production inventory before any separately authorized release.

## December 19 rehearsal

The [manifest](p235-manifest.json) identifies the isolated product build at `e2fe70b30275237accf6cd0d90a567ce66a7cb05`. Each path maps to SHA-256 and byte count. The edition ID hashes the sorted compact JSON inventory.

```text
dd00756ebfc892c4f3218d23095f6fec15620a2c5ccc72000d9f1f24993d68e7
```

The exercise stored 223 files with 27,118,938 payload bytes, including 103 HTML pages. The local drill took 5.56 seconds including a correction build. Restoration and comparison took 0.40 seconds. Scratch files totaled 104,051,064 bytes at the final measurement, excluding shared dependencies. These observations exclude the initial build and network downloads. They are neither peak usage nor a service guarantee.

The first capture and verified restore are in `/private/tmp/fq-p235-reviewed-20261219` on the rehearsal machine. Temporary storage can expire. A separate recursive comparison matched both trees and the CSV. The archived news data belongs to that historical checkpoint.

Download the [2025](https://www.tsa.gov/travel/passenger-volumes/2025) and [2026](https://www.tsa.gov/travel/passenger-volumes) TSA tables as fq-c0-tsa2025.html and fq-c0-tsa2026.html outside the site. From the built checkpoint run `python3 -m scripts.rehearse_refresh "$TABLES"`. This fixture covers the December 7–13 edition. Review new sources before changing its constants.

Both December 19 downloads differed from the archived fingerprints. The original source gate rejected them. Independent parsing matched all 21 dates. No source was replaced. The new SHA-256 values were

- 2025 · `8033d3acf4c4b59f7fc0ae3d719e331c5bd4265ae91b53d666d4d075e1676f1e`
- 2026 · `1c773fa608ea9e4e3b0ead8b7ff88e9c73a981b73b3ac0b2ce5e7057125d2ed5`

A synthetic increase of 1,000 on December 8 changed only weeklyCounts.json and dist/weekly/index.html. The reviewed pointer stayed fixed. The drill rejected any other file difference. Run `python3 -m unittest discover -s tests -p test_refresh_archive.py` for duplicate, corruption, interruption, concurrent writer and missing coverage tests.

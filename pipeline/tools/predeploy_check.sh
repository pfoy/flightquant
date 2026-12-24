#!/bin/sh
# Run after `npm run build`, before deploy. Fails if any page in the live sitemap is missing from dist/.
cd "$(dirname "$0")/../.." || exit 1
curl -s "https://flightquant.com/sitemap-index.xml?v=$$" | grep -o '<loc>[^<]*' | sed 's#<loc>https://flightquant.com##' | sort > /tmp/fq_prod_pages.txt
(cd dist && find . -name index.html | sed 's/^\.//; s/index.html$//' | sort) > /tmp/fq_dist_pages.txt
missing=$(comm -23 /tmp/fq_prod_pages.txt /tmp/fq_dist_pages.txt)
# Only allow the retired page when the built permanent redirect and destination are present.
if grep -Fxq '/watchlist/ /on-time/ 301' dist/_redirects && test -s dist/on-time/index.html; then
  missing=$(printf '%s\n' "$missing" | grep -vx '/watchlist/')
fi
test -s /tmp/fq_prod_pages.txt || { echo "STOP: empty live inventory"; exit 1; }
if [ -n "$missing" ]; then echo "STOP: live pages missing from this build:"; echo "$missing"; exit 1; fi
echo "predeploy ok: $(wc -l < /tmp/fq_prod_pages.txt | tr -d ' ') live URLs covered by pages or reviewed redirects"

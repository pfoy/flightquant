#!/bin/sh
# Run after `npm run build`, before deploy. Fails if any page in the live sitemap is missing from dist/.
cd "$(dirname "$0")/../.." || exit 1
curl -s "https://flightquant.com/sitemap-index.xml?v=$$" | grep -o '<loc>[^<]*' | sed 's#<loc>https://flightquant.com##' | sort > /tmp/fq_prod_pages.txt
(cd dist && find . -name index.html | sed 's/^\.//; s/index.html$//' | sort) > /tmp/fq_dist_pages.txt
missing=$(comm -23 /tmp/fq_prod_pages.txt /tmp/fq_dist_pages.txt)
if [ -n "$missing" ]; then echo "STOP: live pages missing from this build:"; echo "$missing"; exit 1; fi
echo "predeploy ok: $(wc -l < /tmp/fq_prod_pages.txt | tr -d ' ') live pages all present in dist"

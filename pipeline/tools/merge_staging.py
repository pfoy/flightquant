"""Merge one writer-staged story into src/data/news.json.
usage (repo root): python3 pipeline/tools/merge_staging.py <slug>
- table "footnote" is folded into the caption (tables render only caption/headers/rows)
- "altText" becomes imageAlt; "coverCandidate" is fetched with news_figures.py --cover
- pending figures ({"figure": {"fetch": ...}}) are fetched with news_figures.py <slug>
- the staging file is renamed to .merged
"""
import json, os, subprocess, sys
from datetime import datetime, timezone
sys.path.insert(0, 'pipeline')
from newsjson import load, save

slug = sys.argv[1]
p = f'data-staging/{slug}.json'
s = json.load(open(p))
cover = s.pop('coverCandidate', None)
alt = s.pop('altText', None) or s.get('imageAlt', '')
s['imageAlt'] = alt
# publishedAt = when we publish, never when the news broke (owner 2026-12-14: no backdating)
s['publishedAt'] = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:00Z')
for v in s.get('visuals', []):
    t = v.get('table')
    if t and t.get('footnote'):
        t['caption'] = (t.get('caption', '').rstrip('. ') + '. ' + t.pop('footnote')).strip('. ') + '.'
d = load()
assert slug not in {x['slug'] for x in d}, 'duplicate slug'
d.append(s)
save(d)
if cover:
    r = subprocess.run(['python3', 'pipeline/news_figures.py', '--cover', cover, slug, '--alt', alt], capture_output=True, text=True)
    print(r.stdout.strip(), r.stderr.strip()[-300:])
if any('fetch' in (v.get('figure') or {}) for v in s.get('visuals', [])):
    r = subprocess.run(['python3', 'pipeline/news_figures.py', slug], capture_output=True, text=True)
    print(r.stdout.strip()[-400:], r.stderr.strip()[-300:])
if not cover and s.get('imagePrompt'):
    print(f"NEEDS GEMINI COVER {slug}: {s['imagePrompt']}")
os.rename(p, p + '.merged')
print('merged', slug)

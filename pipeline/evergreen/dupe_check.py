#!/usr/bin/env python3
"""Repeated-text check for evergreen pages (scaled-content guard). Run after a build.

  python3 pipeline/evergreen/dupe_check.py [dist] [section ...] [-v]   (-v lists the thinnest pages)
  e.g. python3 pipeline/evergreen/dupe_check.py dist glossary compare playbooks academy

For each section (dist/<section>/*/index.html) it reports:
  - % of paragraphs (p/li/td, > 60 chars) that appear on 3+ pages of that section
  - median words per page that are UNIQUE to that page
  - pages under 250 unique words (thin: rewrite or noindex)
  - the most repeated paragraphs (find their source in the templates and remove them)
Gate: a section should be under ~5% repeated; nav cards and source lines are fine.
"""
import collections
import glob
import html
import re
import sys

flags = [a for a in sys.argv[1:] if a.startswith('-')]
args = [a for a in sys.argv[1:] if not a.startswith('-')]
root = args[0] if args else 'dist'
sections = args[1:] or sorted({p.split('/')[-3] for p in glob.glob(f'{root}/*/*/index.html')})


def paras(path):
    s = open(path, errors='ignore').read()
    s = re.sub(r'<(script|style|nav|header|footer|svg)[^>]*>.*?</\1>', '', s, flags=re.S)
    out = set()
    # (?:\s[^>]*)? so <path>, <link>, <tdata> etc. are not read as <p>/<li>/<td>
    for p in re.findall(r'<(?:p|li|td)(?:\s[^>]*)?>(.*?)</(?:p|li|td)>', s, flags=re.S):
        t = html.unescape(re.sub(r'<[^>]+>', '', p)).strip()
        if len(t) > 60:
            out.add(t)
    return out


for sec in sections:
    files = glob.glob(f'{root}/{sec}/*/index.html')
    if len(files) < 3:
        continue
    per = {f: paras(f) for f in files}
    cnt = collections.Counter(p for v in per.values() for p in v)
    tot = sum(len(v) for v in per.values()) or 1
    shared = sum(1 for v in per.values() for p in v if cnt[p] >= 3)
    uniq = sorted(sum(len(p.split()) for p in v if cnt[p] < 3) for v in per.values())
    thin = sum(1 for u in uniq if u < 250)
    print(f'{sec}: {len(files)} pages | {shared * 100 // tot}% repeated | median unique words {uniq[len(uniq) // 2]} | under 250 unique: {thin}')
    if '-v' in flags:
        low = sorted((sum(len(p.split()) for p in v if cnt[p] < 3), f.split('/')[-2]) for f, v in per.items())
        print('    thinnest:', ', '.join(f'{s} {w}' for w, s in low[:8]))
    for p, c in cnt.most_common(5):
        if c >= 3:
            print(f'    x{c}  {p[:100]}')

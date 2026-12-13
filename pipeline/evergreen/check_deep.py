#!/usr/bin/env python3
"""Validate evergreen rewrites in src/data/<section>-deep/<slug>.json (see DEEP_BRIEF.md).

    python3 pipeline/evergreen/check_deep.py                  # every deep file
    python3 pipeline/evergreen/check_deep.py airlines aal hlt # these slugs in one section
Run after `npm run build` (internal links are checked against dist/). Exit 1 on any problem.
"""
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SECTIONS = {'airlines': 'src/data/airline-deep'}
BANNED = ['massive', 'stunning', 'skyrocket', 'plummet', 'game-changer', 'landscape', 'delve', 'unlock',
          'supercharge', 'in conclusion', 'it is important to note']


def live_slugs(section: str) -> set[str]:
    return {os.path.basename(os.path.dirname(p)) for p in glob.glob(os.path.join(ROOT, 'dist', section, '*', 'index.html'))}


def check(section: str, path: str) -> list[str]:
    sl = os.path.basename(path)[:-5]
    try:
        e = json.load(open(path))
    except Exception as x:  # noqa: BLE001
        return [f'invalid JSON: {x}']
    errs = []
    if e.get('slug') != sl:
        errs.append('slug field does not match filename')
    if sl not in live_slugs(section):
        errs.append(f'no built page /{section}/{sl}/ (run npm run build)')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', e.get('updated', '')):
        errs.append('updated must be YYYY-MM-DD')
    if e.get('title') and len(e['title']) > 65:
        errs.append(f"title {len(e['title'])} chars (max 65)")
    md = e.get('metaDescription', '')
    if md and not 110 <= len(md) <= 165:
        errs.append(f'metaDescription {len(md)} chars (110-165)')
    secs = e.get('sections', [])
    if not 3 <= len(secs) <= 8:
        errs.append(f'{len(secs)} sections (3-8)')
    words = sum(len(re.sub('<[^>]+>', ' ', p).split()) for s in secs for p in s.get('paras', []))
    if words < 600:
        errs.append(f'{words} words in sections (min 600)')
    for s in secs:
        t = s.get('table')
        if t and (len(t.get('headers', [])) > 5 or any(len(r) != len(t['headers']) for r in t.get('rows', []))):
            errs.append(f"table in '{s.get('h')}': max 5 columns, rows must match headers")
        for p in s.get('paras', []):
            if re.search(r'<(?!/?(a|strong)\b)[a-z]', p):
                errs.append('only <a href> and <strong> allowed in paras')
            for href in re.findall(r'href="([^"]+)"', p):
                if href.startswith('/') and not os.path.exists(os.path.join(ROOT, 'dist', href.strip('/').split('#')[0], 'index.html')):
                    errs.append(f'internal link not found in dist: {href}')
    if len(e.get('faqs', [])) < 3:
        errs.append('need 3+ faqs')
    srcs = e.get('sources', [])
    if len(srcs) < 2:
        errs.append('need 2+ sources')
    errs += [f"source url not https: {s.get('url')}" for s in srcs if not str(s.get('url', '')).startswith('https://')]
    blob = json.dumps(e, ensure_ascii=False)
    if '—' in blob:
        errs.append('contains em dash')
    errs += [f'banned word "{w}"' for w in BANNED if re.search(r'\b' + re.escape(w) + r'\b', blob.lower())]
    return errs


def main() -> int:
    args = sys.argv[1:]
    todo = []
    if args:
        sec = args[0]
        todo = [(sec, os.path.join(ROOT, SECTIONS[sec], f'{s}.json')) for s in args[1:]] or \
               [(sec, p) for p in sorted(glob.glob(os.path.join(ROOT, SECTIONS[sec], '*.json')))]
    else:
        todo = [(sec, p) for sec, d in SECTIONS.items() for p in sorted(glob.glob(os.path.join(ROOT, d, '*.json')))]
    bad = 0
    for sec, p in todo:
        errs = check(sec, p) if os.path.exists(p) else ['file missing']
        name = f'{sec}/{os.path.basename(p)[:-5]}'
        if errs:
            bad += 1
            print(f'FAIL {name}:\n  - ' + '\n  - '.join(errs))
        else:
            print(f'ok   {name}')
    # the gate every push: no paragraph repeated on 3+ pages of the section
    out = subprocess.run(['python3', os.path.join(ROOT, 'pipeline/evergreen/dupe_check.py'), os.path.join(ROOT, 'dist'),
                          *SECTIONS.keys()], capture_output=True, text=True).stdout
    print(out.strip())
    print(f'{len(todo) - bad}/{len(todo)} deep files ok')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
